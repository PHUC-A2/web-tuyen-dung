import type { Company, Job } from '@/models';
import { sequelize } from '@/lib/database';
import { ApiError } from '@/lib/http';
import { hasErrors, validateJobModerationInput } from '@/lib/validation';
import { AuditLogRepository, CompanyRepository, JobRepository } from '@/repositories';
import type { RequestContext } from '@/types/auth';
import {
  type AdminJobCompanyDto,
  type AdminJobDecision,
  type AdminJobDetailDto,
  type AdminJobListItemDto,
  type AdminJobListDto,
  type AdminJobListQuery,
} from '@/types/adminJob';
import { NotificationService } from './NotificationService';
import { toJobMajors, toJobSkills, type JobWithRelations } from './jobMappers';

/**
 * Nghiệp vụ kiểm duyệt tin tuyển dụng (T18.1 — UC22).
 *
 * - Danh sách tin theo trạng thái (mặc định PENDING_APPROVAL), lọc & tìm kiếm; xem chi tiết kèm
 *   doanh nghiệp đăng tin.
 * - Duyệt (PUBLISHED + `published_at`) hoặc từ chối (REJECTED kèm lý do bắt buộc); cập nhật
 *   `reviewed_by/at`.
 * - Thông báo kết quả cho nhà tuyển dụng (T16) trong cùng transaction với cập nhật trạng thái.
 * - Ghi `audit_logs` cho mọi quyết định (BR13).
 */

type AdminJobRecord = Job & {
  company?: (Company & { industry?: { id: number; name: string } | null }) | null;
  industry?: { id: number; name: string } | null;
};

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toAdminJobListItemDto(job: AdminJobRecord): AdminJobListItemDto {
  return {
    id: job.id,
    title: job.title,
    slug: job.slug,
    companyId: job.companyId,
    companyName: job.company?.name ?? '',
    companyVerificationStatus: job.company?.verificationStatus ?? 'PENDING',
    industryName: job.industry?.name ?? null,
    employmentType: job.employmentType,
    jobLevel: job.jobLevel,
    workMode: job.workMode,
    province: job.province,
    deadline: job.deadline,
    status: job.status,
    reviewedAt: toIso(job.reviewedAt),
    rejectionReason: job.rejectionReason,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}

function toAdminJobCompanyDto(company: AdminJobRecord['company']): AdminJobCompanyDto | null {
  if (!company) return null;
  return {
    id: company.id,
    name: company.name,
    slug: company.slug,
    logoUrl: company.logoUrl,
    province: company.province,
    verificationStatus: company.verificationStatus,
    email: company.email,
    phone: company.phone,
    address: company.address,
    website: company.website,
    industryName: company.industry?.name ?? null,
  };
}

function toAdminJobDetailDto(job: AdminJobRecord): AdminJobDetailDto {
  const withRelations = job as unknown as JobWithRelations;
  return {
    ...toAdminJobListItemDto(job),
    description: job.description,
    requirements: job.requirements,
    benefits: job.benefits,
    quantity: job.quantity,
    location: job.location,
    salaryMin: toNumber(job.salaryMin),
    salaryMax: toNumber(job.salaryMax),
    salaryCurrency: job.salaryCurrency,
    isSalaryNegotiable: job.isSalaryNegotiable,
    reviewedById: job.reviewedBy,
    company: toAdminJobCompanyDto(job.company),
    skills: toJobSkills(withRelations),
    majors: toJobMajors(withRelations),
  };
}

/** Ghi nhật ký hoạt động; lỗi nhật ký không làm hỏng luồng nghiệp vụ chính (BR13). */
async function safeAudit(input: Parameters<typeof AuditLogRepository.create>[0]): Promise<void> {
  try {
    await AuditLogRepository.create(input);
  } catch (error) {
    console.error('[audit] Không ghi được audit log kiểm duyệt tin tuyển dụng:', error);
  }
}

export class AdminJobService {
  /** T18.1 — danh sách tin kèm lọc trạng thái, từ khóa và phân trang. */
  static async list(query: AdminJobListQuery): Promise<AdminJobListDto> {
    const { rows, count } = await JobRepository.listForAdmin(query);
    return {
      items: rows.map((job) => toAdminJobListItemDto(job as AdminJobRecord)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
    };
  }

  /** T18.1 — chi tiết tin kèm doanh nghiệp đăng tin phục vụ duyệt/từ chối. */
  static async getDetail(id: number): Promise<AdminJobDetailDto> {
    const job = await JobRepository.findDetailForAdmin(id);
    if (!job) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    return toAdminJobDetailDto(job as AdminJobRecord);
  }

  /** T18.1 — duyệt (PUBLISHED) hoặc từ chối (REJECTED + lý do) và thông báo nhà tuyển dụng. */
  static async moderate(
    adminId: number,
    jobId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<AdminJobDetailDto> {
    const { values, errors } = validateJobModerationInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu kiểm duyệt tin tuyển dụng không hợp lệ.', errors);
    }

    const job = await JobRepository.findById(jobId);
    if (!job) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    if (job.status !== 'PENDING_APPROVAL') {
      throw new ApiError(409, 'Chỉ có thể kiểm duyệt tin đang ở trạng thái chờ duyệt.');
    }

    const company = await CompanyRepository.findById(job.companyId);
    const decision = values.decision as AdminJobDecision;
    const approved = decision === 'PUBLISHED';
    const decidedAt = new Date();

    await sequelize.transaction(async (transaction) => {
      await JobRepository.updateStatus(
        jobId,
        approved
          ? {
              status: 'PUBLISHED',
              reviewedBy: adminId,
              reviewedAt: decidedAt,
              publishedAt: decidedAt,
              rejectionReason: null,
            }
          : {
              status: 'REJECTED',
              reviewedBy: adminId,
              reviewedAt: decidedAt,
              rejectionReason: values.rejectionReason,
            },
        transaction,
      );

      if (company) {
        await NotificationService.jobModerationResultToEmployer(
          company.ownerUserId,
          job.title,
          jobId,
          approved,
          values.rejectionReason,
          transaction,
        );
      }
    });

    await safeAudit({
      userId: adminId,
      action: approved ? 'JOB_APPROVED' : 'JOB_REJECTED',
      entityType: 'job',
      entityId: jobId,
      oldValues: { status: job.status },
      newValues: {
        status: approved ? 'PUBLISHED' : 'REJECTED',
        rejectionReason: approved ? null : values.rejectionReason,
      },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminJobService.getDetail(jobId);
  }
}
