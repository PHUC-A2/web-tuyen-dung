import type { Company, Invitation } from '@/models';
import { sequelize } from '@/lib/database';
import { ApiError } from '@/lib/http';
import {
  hasErrors,
  validateInvitationInput,
  validateInvitationResponseInput,
} from '@/lib/validation';
import {
  CandidateRepository,
  CompanyRepository,
  InvitationRepository,
  JobRepository,
  UserRepository,
} from '@/repositories';
import type { CandidateListItemDto } from '@/types/candidate';
import type { InvitationStatus } from '@/types/enums';
import type {
  EmployerInvitationDto,
  InvitationListDto,
  InvitationListQuery,
  StudentInvitationDto,
} from '@/types/invitation';
import { toCandidateListItemDto, type CandidateUser } from './CandidateService';
import { NotificationService } from './NotificationService';
import type { JobWithRelations } from './jobMappers';
import {
  toEmployerInvitationDto,
  toStudentInvitationDto,
  type InvitationWithRelations,
} from './invitationMappers';

/**
 * Nghiệp vụ gửi & phản hồi lời mời ứng tuyển (T15.2/T15.3 — UC17/UC18).
 *
 * - Lời mời luôn gắn một tin đang hoạt động của chính nhà tuyển dụng (BR10).
 * - Chấp nhận lời mời KHÔNG đồng nghĩa với được tuyển (BR11) — chỉ ghi nhận phản hồi.
 * - Mọi phản hồi/thu hồi ghi nhận thời điểm `responded_at` và thông báo cho bên còn lại.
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

export class InvitationService {
  /** Lấy hồ sơ doanh nghiệp của Employer; ném 404 nếu chưa có hồ sơ. */
  private static async requireCompany(userId: number): Promise<Company> {
    const company = await CompanyRepository.findByOwnerUserId(userId);
    if (!company) {
      throw new ApiError(404, 'Bạn cần tạo hồ sơ doanh nghiệp trước khi gửi lời mời ứng tuyển.');
    }
    if (company.status === 'LOCKED') {
      throw new ApiError(
        403,
        'Doanh nghiệp của bạn đang bị khóa. Mọi thao tác gửi lời mời ứng tuyển tạm thời dừng.',
      );
    }
    return company;
  }

  /** Xác định tin thuộc quyền sở hữu của Employer hiện tại (BR03/BR10). */
  private static async requireOwnedJob(userId: number, jobId: number): Promise<JobWithRelations> {
    const company = await InvitationService.requireCompany(userId);
    const job = await JobRepository.findOwnedById(jobId, company.id);
    if (!job) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    return job as JobWithRelations;
  }

  /** Nạp thẻ ứng viên (BR09) cho một sinh viên. */
  private static async loadCandidate(studentId: number): Promise<CandidateListItemDto> {
    const users = (await CandidateRepository.listWithRelationsByIds([studentId])) as CandidateUser[];
    const found = users[0];
    if (found) return toCandidateListItemDto(found);
    const user = await UserRepository.findById(studentId);
    return {
      userId: studentId,
      fullName: user?.fullName ?? 'Ứng viên',
      avatarUrl: user?.avatarUrl ?? null,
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
  /* UC17 — Nhà tuyển dụng gửi & quản lý lời mời                             */
  /* ---------------------------------------------------------------------- */

  /** T15.2 — gửi lời mời ứng tuyển gắn một tin đang hoạt động (BR10); chặn trùng. */
  static async create(userId: number, input: Record<string, unknown>): Promise<EmployerInvitationDto> {
    const { values, errors } = validateInvitationInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu lời mời không hợp lệ.', errors);
    }

    const job = await InvitationService.requireOwnedJob(userId, values.jobId as number);
    if (job.status !== 'PUBLISHED' || job.deadline < todayIsoDate()) {
      throw new ApiError(409, 'Chỉ có thể mời ứng tuyển vào tin đang hiển thị còn hạn.');
    }

    const student = await UserRepository.findById(values.studentId as number);
    if (!student || student.role !== 'STUDENT') {
      throw new ApiError(404, 'Không tìm thấy ứng viên để mời ứng tuyển.');
    }

    const duplicate = await InvitationRepository.findPendingByJobAndStudent(job.id, student.id);
    if (duplicate) {
      throw new ApiError(409, 'Bạn đã gửi lời mời đang chờ phản hồi cho ứng viên này ở tin tuyển dụng này.');
    }

    const company = await CompanyRepository.findById(job.companyId);
    const expiresAt = new Date(Date.now() + values.expiresInDays * 24 * 60 * 60 * 1000);

    const invitationId = await sequelize.transaction(async (transaction) => {
      const invitation = await InvitationRepository.create(
        {
          jobId: job.id,
          studentId: student.id,
          employerUserId: userId,
          message: values.message,
          expiresAt,
        },
        transaction,
      );
      await NotificationService.invitationReceivedToStudent(
        student.id,
        company?.name ?? 'Doanh nghiệp',
        job.title,
        invitation.id,
        transaction,
      );
      return invitation.id;
    });

    const detail = (await InvitationRepository.findById(invitationId)) as InvitationWithRelations;
    return toEmployerInvitationDto(detail, await InvitationService.loadCandidate(student.id));
  }

  /** T15.2 — danh sách lời mời đã gửi của nhà tuyển dụng. */
  static async listSent(
    userId: number,
    query: InvitationListQuery,
  ): Promise<InvitationListDto<EmployerInvitationDto>> {
    const { rows, count } = await InvitationRepository.listByEmployer(userId, query);
    const ids = rows.map((row: Invitation) => row.studentId);
    const users = (await CandidateRepository.listWithRelationsByIds(Array.from(new Set(ids)))) as CandidateUser[];
    const candidates = new Map(users.map((user) => [user.id, toCandidateListItemDto(user)]));

    return {
      items: rows.map((row) => {
        const invitation = row as InvitationWithRelations;
        const candidate =
          candidates.get(invitation.studentId) ??
          ({
            userId: invitation.studentId,
            fullName: invitation.student?.fullName ?? 'Ứng viên',
            avatarUrl: invitation.student?.avatarUrl ?? null,
            headline: null,
            province: null,
            desiredPosition: null,
            currentEducation: null,
            skills: [],
            workModes: [],
            experienceCount: 0,
            projectCount: 0,
          } satisfies CandidateListItemDto);
        return toEmployerInvitationDto(invitation, candidate);
      }),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** T15.2 — thu hồi lời mời đang chờ phản hồi; thông báo cho sinh viên. */
  static async cancel(userId: number, invitationId: number): Promise<EmployerInvitationDto> {
    const invitation = (await InvitationRepository.findById(invitationId)) as InvitationWithRelations | null;
    if (!invitation || invitation.employerUserId !== userId) {
      throw new ApiError(404, 'Không tìm thấy lời mời ứng tuyển.');
    }
    if (invitation.status !== 'PENDING') {
      throw new ApiError(409, 'Chỉ có thể thu hồi lời mời đang chờ phản hồi.');
    }

    const job = invitation.job as JobWithRelations | undefined;
    const company = job ? await CompanyRepository.findById(job.companyId) : null;

    await sequelize.transaction(async (transaction) => {
      await InvitationRepository.updateStatus(invitation.id, { status: 'CANCELLED' }, transaction);
      await NotificationService.invitationCancelledToStudent(
        invitation.studentId,
        company?.name ?? 'Doanh nghiệp',
        job?.title ?? '',
        transaction,
      );
    });

    const updated = (await InvitationRepository.findById(invitation.id)) as InvitationWithRelations;
    return toEmployerInvitationDto(updated, await InvitationService.loadCandidate(invitation.studentId));
  }

  /* ---------------------------------------------------------------------- */
  /* UC18 — Sinh viên phản hồi lời mời                                       */
  /* ---------------------------------------------------------------------- */

  /** T15.3 — danh sách lời mời sinh viên nhận được. */
  static async listReceived(
    studentId: number,
    query: InvitationListQuery,
  ): Promise<InvitationListDto<StudentInvitationDto>> {
    const { rows, count } = await InvitationRepository.listByStudent(studentId, query);
    return {
      items: rows.map((row) => toStudentInvitationDto(row as InvitationWithRelations)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /**
   * T15.3 — chấp nhận/từ chối lời mời: cập nhật `status` + `responded_at`.
   * Chấp nhận chỉ ghi nhận phản hồi, KHÔNG đồng nghĩa được tuyển (BR11).
   */
  static async respond(
    studentId: number,
    invitationId: number,
    input: Record<string, unknown>,
  ): Promise<StudentInvitationDto> {
    const { values, errors } = validateInvitationResponseInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu phản hồi lời mời không hợp lệ.', errors);
    }

    const invitation = (await InvitationRepository.findById(invitationId)) as InvitationWithRelations | null;
    if (!invitation || invitation.studentId !== studentId) {
      throw new ApiError(404, 'Không tìm thấy lời mời ứng tuyển.');
    }
    if (invitation.status !== 'PENDING') {
      throw new ApiError(409, 'Lời mời đã được phản hồi hoặc không còn hiệu lực.');
    }
    if (invitation.expiresAt && invitation.expiresAt.getTime() < Date.now()) {
      throw new ApiError(409, 'Lời mời đã hết hạn phản hồi.');
    }

    const nextStatus: InvitationStatus = values.accept ? 'ACCEPTED' : 'DECLINED';
    const job = invitation.job as JobWithRelations | undefined;
    const student = await UserRepository.findById(studentId);

    await sequelize.transaction(async (transaction) => {
      await InvitationRepository.updateStatus(
        invitation.id,
        { status: nextStatus, respondedAt: new Date() },
        transaction,
      );
      await NotificationService.invitationRespondedToEmployer(
        invitation.employerUserId,
        student?.fullName ?? 'Ứng viên',
        job?.title ?? '',
        values.accept,
        transaction,
      );
    });

    const updated = (await InvitationRepository.findById(invitation.id)) as InvitationWithRelations;
    return toStudentInvitationDto(updated);
  }
}
