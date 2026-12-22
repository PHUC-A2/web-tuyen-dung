import type { Company } from '@/models';
import { sequelize } from '@/lib/database';
import { ApiError } from '@/lib/http';
import { hasErrors, validateJobInput, type JobValues } from '@/lib/validation';
import {
  AuditLogRepository,
  CatalogRepository,
  CompanyRepository,
  JobMajorRepository,
  JobRepository,
  JobSkillRepository,
} from '@/repositories';
import type { RequestContext } from '@/types/auth';
import type { JobDto, JobListQuery, JobListResultDto } from '@/types/job';
import { toJobDto, toJobListItemDto, type JobWithRelations } from './jobMappers';
import { NotificationService } from './NotificationService';

/**
 * Nghiệp vụ tin tuyển dụng:
 * - T08 (UC08): nhà tuyển dụng tạo/sửa tin, xem danh sách quản lý, gửi duyệt, đóng tin (BR03).
 * - T09 (UC09/UC13): tìm kiếm, lọc và xem chi tiết tin công khai (chỉ tin PUBLISHED còn hạn — BR04).
 *
 * Mọi thao tác thay đổi trạng thái quan trọng đều ghi `audit_logs` (BR13).
 */

/** Ngày hôm nay theo giờ địa phương (YYYY-MM-DD). */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Dữ liệu lưu tin (khớp `jobs`) tách từ giá trị đã kiểm tra. */
function toRepoPayload(values: JobValues) {
  return {
    title: values.title,
    slug: values.slug,
    description: values.description,
    requirements: values.requirements,
    benefits: values.benefits,
    industryId: values.industryId,
    employmentType: values.employmentType,
    jobLevel: values.jobLevel,
    workMode: values.workMode,
    salaryMin: values.salaryMin,
    salaryMax: values.salaryMax,
    salaryCurrency: values.salaryCurrency,
    isSalaryNegotiable: values.isSalaryNegotiable,
    quantity: values.quantity,
    location: values.location,
    province: values.province,
    deadline: values.deadline,
  };
}

export class JobService {
  /** Lấy hồ sơ doanh nghiệp của Employer; ném 404 nếu chưa có hồ sơ. */
  private static async requireCompany(userId: number): Promise<Company> {
    const company = await CompanyRepository.findByOwnerUserId(userId);
    if (!company) {
      throw new ApiError(404, 'Bạn cần tạo hồ sơ doanh nghiệp trước khi quản lý tin tuyển dụng.');
    }
    if (company.status === 'LOCKED') {
      throw new ApiError(
        403,
        'Doanh nghiệp của bạn đang bị khóa. Mọi thao tác quản lý tin tuyển dụng tạm thời dừng.',
      );
    }
    return company;
  }

  /** Xác định tin thuộc quyền sở hữu của Employer hiện tại (BR03). */
  private static async requireOwned(userId: number, jobId: number): Promise<JobWithRelations> {
    const company = await JobService.requireCompany(userId);
    const job = await JobRepository.findOwnedById(jobId, company.id);
    if (!job) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    return job as JobWithRelations;
  }

  /** Kiểm tra danh mục tham chiếu (lĩnh vực, kỹ năng, ngành học) còn hiệu lực. */
  private static async validateCatalogs(values: JobValues): Promise<void> {
    const industry = await CatalogRepository.findActiveIndustryById(values.industryId);
    if (!industry) {
      throw new ApiError(422, 'Dữ liệu tin tuyển dụng không hợp lệ.', {
        industryId: 'Lĩnh vực hoạt động không tồn tại trong danh mục.',
      });
    }

    if (values.skills.length > 0) {
      const skillIds = values.skills.map((skill) => skill.skillId);
      const found = await CatalogRepository.listActiveByIds(skillIds);
      const foundIds = new Set(found.map((skill) => skill.id));
      if (skillIds.some((id) => !foundIds.has(id))) {
        throw new ApiError(422, 'Dữ liệu tin tuyển dụng không hợp lệ.', {
          skills: 'Có kỹ năng không tồn tại trong danh mục.',
        });
      }
    }

    if (values.majors.length > 0) {
      const majorIds = values.majors.map((major) => major.majorId);
      const found = await CatalogRepository.listActiveMajorsByIds(majorIds);
      const foundIds = new Set(found.map((major) => major.id));
      if (majorIds.some((id) => !foundIds.has(id))) {
        throw new ApiError(422, 'Dữ liệu tin tuyển dụng không hợp lệ.', {
          majors: 'Có ngành học không tồn tại trong danh mục.',
        });
      }
    }
  }

  /** Kiểm tra slug duy nhất toàn hệ thống (bỏ qua chính tin đang cập nhật). */
  private static async assertSlugAvailable(slug: string, ignoreId?: number): Promise<void> {
    const owner = await JobRepository.findBySlug(slug);
    if (owner && owner.id !== ignoreId) {
      throw new ApiError(409, 'Định danh (slug) đã được sử dụng.', {
        slug: 'Định danh này đã tồn tại, vui lòng chọn định danh khác.',
      });
    }
  }

  /** Ghi nhật ký hoạt động; lỗi nhật ký không làm hỏng luồng nghiệp vụ chính (BR13). */
  private static async writeAudit(
    userId: number,
    action: string,
    jobId: number,
    context: RequestContext,
    newValues?: object,
  ): Promise<void> {
    try {
      await AuditLogRepository.create({
        userId,
        action,
        entityType: 'job',
        entityId: jobId,
        newValues: newValues ?? null,
        ipAddress: context.ipAddress ?? null,
        userAgent: context.userAgent ?? null,
      });
    } catch (error) {
      console.error('[audit] Không ghi được audit log tin tuyển dụng:', error);
    }
  }

  /* ---------------------------------------------------------------------- */
  /* T08 — Quản lý tin tuyển dụng của nhà tuyển dụng                        */
  /* ---------------------------------------------------------------------- */

  /** T08.3 — danh sách tin theo doanh nghiệp sở hữu, lọc trạng thái & phân trang. */
  static async listManaged(userId: number, query: JobListQuery): Promise<JobListResultDto> {
    const company = await JobService.requireCompany(userId);
    const { rows, count } = await JobRepository.listManaged(company.id, query);

    return {
      items: rows.map((job) => toJobListItemDto(job as JobWithRelations)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
    };
  }

  /** Chi tiết tin thuộc quyền sở hữu (kèm lý do từ chối nếu có). */
  static async getManaged(userId: number, jobId: number): Promise<JobDto> {
    const job = await JobService.requireOwned(userId, jobId);
    return toJobDto(job);
  }

  /** T08.1 — tạo tin mới ở trạng thái DRAFT kèm kỹ năng và ngành học phù hợp. */
  static async create(
    userId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<JobDto> {
    const company = await JobService.requireCompany(userId);

    const { values, errors } = validateJobInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu tin tuyển dụng không hợp lệ.', errors);
    }
    await JobService.validateCatalogs(values);
    await JobService.assertSlugAvailable(values.slug);

    const jobId = await sequelize.transaction(async (transaction) => {
      const job = await JobRepository.create(
        { companyId: company.id, createdBy: userId, ...toRepoPayload(values) },
        transaction,
      );
      await JobSkillRepository.replaceForJob(job.id, values.skills, transaction);
      await JobMajorRepository.replaceForJob(job.id, values.majors, transaction);
      return job.id;
    });

    await JobService.writeAudit(userId, 'JOB_CREATED', jobId, context);
    return JobService.getManaged(userId, jobId);
  }

  /** T08.1 — chỉnh sửa tin ở trạng thái bản nháp hoặc bị từ chối. */
  static async update(
    userId: number,
    jobId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<JobDto> {
    const job = await JobService.requireOwned(userId, jobId);
    if (job.status !== 'DRAFT' && job.status !== 'REJECTED') {
      throw new ApiError(409, 'Chỉ có thể chỉnh sửa tin ở trạng thái bản nháp hoặc bị từ chối.');
    }

    const { values, errors } = validateJobInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu tin tuyển dụng không hợp lệ.', errors);
    }
    await JobService.validateCatalogs(values);
    await JobService.assertSlugAvailable(values.slug, jobId);

    await sequelize.transaction(async (transaction) => {
      await JobRepository.update(jobId, toRepoPayload(values), transaction);
      await JobSkillRepository.replaceForJob(jobId, values.skills, transaction);
      await JobMajorRepository.replaceForJob(jobId, values.majors, transaction);
    });

    await JobService.writeAudit(userId, 'JOB_UPDATED', jobId, context);
    return JobService.getManaged(userId, jobId);
  }

  /**
   * Xóa tin: xóa vật lý khi chưa phát sinh ứng tuyển/lời mời, ngược lại chuyển
   * sang CLOSED để bảo toàn dữ liệu liên quan (~rule 14).
   */
  static async remove(
    userId: number,
    jobId: number,
    context: RequestContext,
  ): Promise<{ deleted: boolean; softDeleted: boolean }> {
    await JobService.requireOwned(userId, jobId);

    const related = await JobRepository.countRelated(jobId);
    if (related > 0) {
      await JobRepository.updateStatus(jobId, { status: 'CLOSED' });
      await JobService.writeAudit(userId, 'JOB_CLOSED', jobId, context, { reason: 'has_relations' });
      return { deleted: true, softDeleted: true };
    }

    await sequelize.transaction(async (transaction) => {
      await JobSkillRepository.replaceForJob(jobId, [], transaction);
      await JobMajorRepository.replaceForJob(jobId, [], transaction);
      await JobRepository.destroy(jobId, transaction);
    });

    await JobService.writeAudit(userId, 'JOB_DELETED', jobId, context);
    return { deleted: true, softDeleted: false };
  }

  /** T08.2 — gửi duyệt: DRAFT/REJECTED → PENDING_APPROVAL. */
  static async submit(userId: number, jobId: number, context: RequestContext): Promise<JobDto> {
    const job = await JobService.requireOwned(userId, jobId);
    if (job.status !== 'DRAFT' && job.status !== 'REJECTED') {
      throw new ApiError(409, 'Chỉ có thể gửi duyệt tin ở trạng thái bản nháp hoặc bị từ chối.');
    }
    if (job.deadline < todayIsoDate()) {
      throw new ApiError(422, 'Không thể gửi duyệt vì hạn ứng tuyển đã qua.', {
        deadline: 'Hạn ứng tuyển phải ở hiện tại hoặc tương lai.',
      });
    }

    await sequelize.transaction(async (transaction) => {
      await JobRepository.updateStatus(
        jobId,
        { status: 'PENDING_APPROVAL', rejectionReason: null },
        transaction,
      );
      await NotificationService.jobSubmittedToAdmins(job.title, jobId, transaction);
    });
    await JobService.writeAudit(userId, 'JOB_SUBMITTED', jobId, context);
    return JobService.getManaged(userId, jobId);
  }

  /** T08.2 — đóng tin: PUBLISHED → CLOSED (tin đã đóng không nhận ứng tuyển). */
  static async close(userId: number, jobId: number, context: RequestContext): Promise<JobDto> {
    const job = await JobService.requireOwned(userId, jobId);
    if (job.status !== 'PUBLISHED') {
      throw new ApiError(409, 'Chỉ có thể đóng tin đang ở trạng thái hiển thị.');
    }

    await JobRepository.updateStatus(jobId, { status: 'CLOSED' });
    await JobService.writeAudit(userId, 'JOB_CLOSED', jobId, context);
    return JobService.getManaged(userId, jobId);
  }

  /* ---------------------------------------------------------------------- */
  /* T09 — Tìm kiếm, lọc & xem chi tiết tin công khai (Client)              */
  /* ---------------------------------------------------------------------- */

  /** T09.1 — danh sách tin công khai (PUBLISHED còn hạn) kèm bộ lọc & phân trang. */
  static async listPublic(query: JobListQuery): Promise<JobListResultDto> {
    const { rows, count } = await JobRepository.listPublic(query);

    return {
      items: rows.map((job) => toJobListItemDto(job as JobWithRelations)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
    };
  }

  /** T09.2 — chi tiết tin công khai theo slug (chỉ tin PUBLISHED; 404 với trạng thái khác). */
  static async getPublicBySlug(slug: string): Promise<JobDto> {
    const job = await JobRepository.findBySlugWithRelations(slug);
    if (!job || job.status !== 'PUBLISHED') {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    const related = job as JobWithRelations;
    // Doanh nghiệp bị khóa: ẩn cả trang chi tiết tin khỏi người xem công khai.
    if (related.company?.status === 'LOCKED') {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    return toJobDto(related);
  }
}
