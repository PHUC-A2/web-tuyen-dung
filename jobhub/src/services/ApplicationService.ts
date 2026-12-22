import type { Application, Company } from '@/models';
import { sequelize } from '@/lib/database';
import { ApiError } from '@/lib/http';
import { hasErrors, validateApplicationInput, validateApplicationStatusInput } from '@/lib/validation';
import {
  ApplicationRepository,
  ApplicationStatusHistoryRepository,
  CandidateRepository,
  CompanyRepository,
  JobRepository,
  ResumeRepository,
  UserRepository,
} from '@/repositories';
import {
  APPLICATION_STATUS_LABELS,
  CLOSED_APPLICATION_STATUSES,
  type ApplicationDetailDto,
  type ApplicationListQuery,
  type EmployerApplicationDto,
  type EmployerApplicationListDto,
  type StudentApplicationDto,
  type StudentApplicationListDto,
} from '@/types/application';
import type { CandidateListItemDto } from '@/types/candidate';
import type { ApplicationStatus, UserRole } from '@/types/enums';
import { toCandidateListItemDto, type CandidateUser } from './CandidateService';
import { NotificationService } from './NotificationService';
import type { JobWithRelations } from './jobMappers';
import {
  toApplicationDetailDto,
  toEmployerApplicationDto,
  toStudentApplicationDto,
  type ApplicationWithRelations,
  type HistoryWithChanger,
} from './applicationMappers';

/**
 * Nghiệp vụ ứng tuyển & quản lý trạng thái đơn (T14 — UC14/UC15).
 *
 * - UC14 (sinh viên): ứng tuyển (BR05), theo dõi danh sách, rút đơn.
 * - UC15 (nhà tuyển dụng): xem ứng viên theo tin, chuyển trạng thái. Mọi thay đổi trạng thái
 *   luôn ghi `application_status_histories` trong cùng transaction (BR12) và thông báo cho
 *   sinh viên; chỉ chủ tin mới được quản lý (BR03).
 */

/** Ngày hôm nay theo giờ địa phương (YYYY-MM-DD). */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function toTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export class ApplicationService {
  /** Lấy hồ sơ doanh nghiệp của Employer; ném 404 nếu chưa có hồ sơ. */
  private static async requireCompany(userId: number): Promise<Company> {
    const company = await CompanyRepository.findByOwnerUserId(userId);
    if (!company) {
      throw new ApiError(404, 'Bạn cần tạo hồ sơ doanh nghiệp trước khi quản lý ứng tuyển.');
    }
    if (company.status === 'LOCKED') {
      throw new ApiError(
        403,
        'Doanh nghiệp của bạn đang bị khóa. Mọi thao tác quản lý ứng tuyển tạm thời dừng.',
      );
    }
    return company;
  }

  /** Xác định tin thuộc quyền sở hữu của Employer hiện tại (BR03). */
  private static async requireOwnedJob(userId: number, jobId: number): Promise<JobWithRelations> {
    const company = await ApplicationService.requireCompany(userId);
    const job = await JobRepository.findOwnedById(jobId, company.id);
    if (!job) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    return job as JobWithRelations;
  }

  /** CV hợp lệ: phải tồn tại, thuộc sở hữu sinh viên và đang hoạt động; mặc định dùng CV chính. */
  private static async resolveResumeId(studentId: number, requested: number | null): Promise<number | null> {
    if (requested !== null) {
      const resume = await ResumeRepository.findById(requested);
      if (!resume || resume.studentId !== studentId || resume.status !== 'ACTIVE') {
        throw new ApiError(422, 'Dữ liệu ứng tuyển không hợp lệ.', {
          resumeId: 'CV không tồn tại hoặc không thuộc quyền sử dụng.',
        });
      }
      return resume.id;
    }

    const resumes = await ResumeRepository.listByStudent(studentId);
    const preferred = resumes.find((item) => item.isDefault) ?? resumes[0];
    return preferred?.id ?? null;
  }

  /** Nạp thẻ ứng viên (Candidate Card — BR09) cho tập id sinh viên. */
  private static async loadCandidates(applications: Application[]): Promise<Map<number, CandidateListItemDto>> {
    const ids = Array.from(new Set(applications.map((item) => item.studentId)));
    const users = (await CandidateRepository.listWithRelationsByIds(ids)) as CandidateUser[];
    return new Map(users.map((user) => [user.id, toCandidateListItemDto(user)]));
  }

  /** Thẻ ứng viên tối thiểu khi chưa nạp được dữ liệu hồ sơ đầy đủ. */
  private static fallbackCandidate(application: ApplicationWithRelations): CandidateListItemDto {
    return {
      userId: application.studentId,
      fullName: application.student?.fullName ?? 'Ứng viên',
      avatarUrl: application.student?.avatarUrl ?? null,
      headline: null,
      province: null,
      desiredPosition: null,
      currentEducation: null,
      skills: [],
      workModes: [],
      experienceCount: 0,
      projectCount: 0,
    };
  }

  /* ---------------------------------------------------------------------- */
  /* UC14 — Sinh viên                                                        */
  /* ---------------------------------------------------------------------- */

  /** T14.1 — ứng tuyển vào một tin đang nhận (BR04/BR05); ghi lịch sử + thông báo 2 bên. */
  static async apply(studentId: number, input: Record<string, unknown>): Promise<StudentApplicationDto> {
    const { values, errors } = validateApplicationInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu ứng tuyển không hợp lệ.', errors);
    }

    const job = await JobRepository.findById(values.jobId as number);
    if (!job) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    const company = await CompanyRepository.findById(job.companyId);
    // Doanh nghiệp bị khóa: tin tạm thời không nhận ứng tuyển.
    if (
      job.status !== 'PUBLISHED' ||
      job.deadline < todayIsoDate() ||
      company?.status === 'LOCKED'
    ) {
      throw new ApiError(409, 'Tin tuyển dụng đã đóng hoặc hết hạn, không thể ứng tuyển.');
    }

    const existing = await ApplicationRepository.findByJobAndStudent(job.id, studentId);
    if (existing) {
      throw new ApiError(409, 'Bạn đã ứng tuyển vào tin tuyển dụng này.');
    }

    const resumeId = await ApplicationService.resolveResumeId(studentId, values.resumeId);
    const student = await UserRepository.findById(studentId);

    const applicationId = await sequelize.transaction(async (transaction) => {
      const application = await ApplicationRepository.create(
        { jobId: job.id, studentId, resumeId, coverLetter: values.coverLetter },
        transaction,
      );
      await ApplicationStatusHistoryRepository.create(
        {
          applicationId: application.id,
          changedBy: studentId,
          oldStatus: null,
          newStatus: 'SUBMITTED',
        },
        transaction,
      );
      await NotificationService.applicationSubmittedToStudent(
        studentId,
        job.title,
        application.id,
        transaction,
      );
      if (company?.ownerUserId) {
        await NotificationService.applicationSubmittedToEmployer(
          company.ownerUserId,
          job.title,
          student?.fullName ?? 'Ứng viên',
          job.id,
          transaction,
        );
      }
      return application.id;
    });

    const detail = await ApplicationRepository.findDetailById(applicationId);
    return toStudentApplicationDto(detail as ApplicationWithRelations);
  }

  /** T14.2 — danh sách đơn ứng tuyển của sinh viên (lọc trạng thái & phân trang). */
  static async listMine(studentId: number, query: ApplicationListQuery): Promise<StudentApplicationListDto> {
    const { rows, count } = await ApplicationRepository.listByStudent(studentId, query);
    return {
      items: rows.map((row) => toStudentApplicationDto(row as ApplicationWithRelations)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** T14.2 — rút đơn ứng tuyển (WITHDRAWN) khi đơn chưa kết thúc; ghi lịch sử + thông báo HR. */
  static async withdraw(studentId: number, applicationId: number): Promise<StudentApplicationDto> {
    const application = (await ApplicationRepository.findDetailById(applicationId)) as
      | ApplicationWithRelations
      | null;
    if (!application || application.studentId !== studentId) {
      throw new ApiError(404, 'Không tìm thấy đơn ứng tuyển.');
    }
    if (application.status === 'WITHDRAWN') {
      throw new ApiError(409, 'Đơn ứng tuyển đã được rút trước đó.');
    }
    if (CLOSED_APPLICATION_STATUSES.includes(application.status)) {
      throw new ApiError(409, 'Không thể rút đơn ở trạng thái hiện tại.');
    }

    const job = application.job as JobWithRelations | undefined;
    const company = job ? await CompanyRepository.findById(job.companyId) : null;

    await sequelize.transaction(async (transaction) => {
      await ApplicationRepository.updateStatus(application.id, 'WITHDRAWN', transaction);
      await ApplicationStatusHistoryRepository.create(
        {
          applicationId: application.id,
          changedBy: studentId,
          oldStatus: application.status,
          newStatus: 'WITHDRAWN',
          note: 'Ứng viên rút đơn ứng tuyển.',
        },
        transaction,
      );
      if (company?.ownerUserId && job) {
        await NotificationService.applicationWithdrawnToEmployer(
          company.ownerUserId,
          job.title,
          application.student?.fullName ?? 'Ứng viên',
          job.id,
          transaction,
        );
      }
    });

    const updated = await ApplicationRepository.findDetailById(application.id);
    return toStudentApplicationDto(updated as ApplicationWithRelations);
  }

  /* ---------------------------------------------------------------------- */
  /* UC15 — Nhà tuyển dụng                                                   */
  /* ---------------------------------------------------------------------- */

  /** T14.3 — danh sách ứng viên thuộc doanh nghiệp, lọc trạng thái/tin & phân trang. */
  static async listManaged(
    userId: number,
    query: ApplicationListQuery,
  ): Promise<EmployerApplicationListDto> {
    const company = await ApplicationService.requireCompany(userId);
    const jobIds = await JobRepository.listIdsByCompany(company.id);

    let rows: Application[] = [];
    let count = 0;

    if (query.jobId) {
      if (!jobIds.includes(query.jobId)) {
        throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
      }
      ({ rows, count } = await ApplicationRepository.listByJob(query.jobId, query));
    } else {
      ({ rows, count } = await ApplicationRepository.listByJobIds(jobIds, query));
    }

    const candidates = await ApplicationService.loadCandidates(rows);
    return {
      items: rows.map((row) =>
        toEmployerApplicationDto(
          row as ApplicationWithRelations,
          candidates.get(row.studentId) ?? ApplicationService.fallbackCandidate(row as ApplicationWithRelations),
        ),
      ),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** T14.3 — danh sách ứng viên của một tin cụ thể (BR03). */
  static async listByJob(
    userId: number,
    jobId: number,
    query: ApplicationListQuery,
  ): Promise<EmployerApplicationListDto> {
    await ApplicationService.requireOwnedJob(userId, jobId);
    const { rows, count } = await ApplicationRepository.listByJob(jobId, query);
    const candidates = await ApplicationService.loadCandidates(rows);

    return {
      items: rows.map((row) =>
        toEmployerApplicationDto(
          row as ApplicationWithRelations,
          candidates.get(row.studentId) ?? ApplicationService.fallbackCandidate(row as ApplicationWithRelations),
        ),
      ),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** T14.2/T14.3 — chi tiết đơn kèm lịch sử; chỉ cho chủ đơn (sinh viên) hoặc chủ tin (BR03). */
  static async getDetail(
    userId: number,
    role: UserRole,
    applicationId: number,
  ): Promise<ApplicationDetailDto> {
    const application = (await ApplicationRepository.findDetailById(applicationId)) as
      | ApplicationWithRelations
      | null;
    if (!application) {
      throw new ApiError(404, 'Không tìm thấy đơn ứng tuyển.');
    }

    if (role === 'STUDENT') {
      if (application.studentId !== userId) {
        throw new ApiError(404, 'Không tìm thấy đơn ứng tuyển.');
      }
    } else if (role === 'EMPLOYER') {
      const company = await CompanyRepository.findByOwnerUserId(userId);
      if (!company || application.job?.companyId !== company.id) {
        throw new ApiError(404, 'Không tìm thấy đơn ứng tuyển.');
      }
      if (company.status === 'LOCKED') {
        throw new ApiError(
          403,
          'Doanh nghiệp của bạn đang bị khóa. Mọi thao tác quản lý ứng tuyển tạm thời dừng.',
        );
      }
    } else {
      throw new ApiError(403, 'Bạn không có quyền truy cập chức năng này.');
    }

    const history = await ApplicationStatusHistoryRepository.listByApplication(applicationId);
    return toApplicationDetailDto(application as ApplicationWithRelations, history as HistoryWithChanger[]);
  }

  /** T14.3 — chuyển trạng thái đơn; luôn ghi lịch sử cùng transaction (BR12) và thông báo. */
  static async updateStatus(
    userId: number,
    applicationId: number,
    input: Record<string, unknown>,
  ): Promise<EmployerApplicationDto> {
    const application = (await ApplicationRepository.findDetailById(applicationId)) as
      | ApplicationWithRelations
      | null;
    if (!application) {
      throw new ApiError(404, 'Không tìm thấy đơn ứng tuyển.');
    }

    const job = application.job as JobWithRelations | undefined;
    const company = await ApplicationService.requireCompany(userId);
    if (!job || job.companyId !== company.id) {
      throw new ApiError(404, 'Không tìm thấy đơn ứng tuyển.');
    }

    const { values, errors } = validateApplicationStatusInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu cập nhật trạng thái không hợp lệ.', errors);
    }

    const nextStatus = values.status as ApplicationStatus;
    if (application.status === nextStatus) {
      throw new ApiError(409, 'Đơn ứng tuyển đã ở trạng thái này.');
    }
    if (CLOSED_APPLICATION_STATUSES.includes(application.status)) {
      throw new ApiError(409, 'Không thể thay đổi trạng thái của đơn đã kết thúc.');
    }

    await sequelize.transaction(async (transaction) => {
      await ApplicationRepository.updateStatus(application.id, nextStatus, transaction);
      await ApplicationStatusHistoryRepository.create(
        {
          applicationId: application.id,
          changedBy: userId,
          oldStatus: application.status,
          newStatus: nextStatus,
          note: values.note,
        },
        transaction,
      );
      await NotificationService.applicationStatusChangedToStudent(
        application.studentId,
        job.title,
        APPLICATION_STATUS_LABELS[nextStatus],
        application.id,
        transaction,
      );
    });

    const updated = await ApplicationRepository.findDetailById(application.id);
    const candidates = await ApplicationService.loadCandidates([updated as Application]);
    return toEmployerApplicationDto(
      updated as ApplicationWithRelations,
      candidates.get(application.studentId) ??
        ApplicationService.fallbackCandidate(updated as ApplicationWithRelations),
    );
  }
}
