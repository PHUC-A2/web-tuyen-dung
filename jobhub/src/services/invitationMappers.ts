import type { Invitation, User } from '@/models';
import type { CandidateListItemDto } from '@/types/candidate';
import type { InvitationStatus } from '@/types/enums';
import type { EmployerInvitationDto, StudentInvitationDto } from '@/types/invitation';
import { toJobListItemDto, type JobWithRelations } from './jobMappers';

/**
 * Chuyển model `Invitation` (kèm quan hệ tin & sinh viên) sang DTO T15 (UC17/UC18).
 */

export type InvitationWithRelations = Invitation & {
  job?: JobWithRelations | null;
  student?: User | null;
};

/**
 * Trạng thái hiển thị: lời mời PENDING đã quá hạn được trình bày là EXPIRED.
 * Việc suy diễn tại thời điểm đọc tránh phải ghi thêm bản ghi (Rule 12).
 */
export function resolveInvitationStatus(invitation: InvitationWithRelations): InvitationStatus {
  if (
    invitation.status === 'PENDING' &&
    invitation.expiresAt &&
    invitation.expiresAt.getTime() < Date.now()
  ) {
    return 'EXPIRED';
  }
  return invitation.status;
}

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

/** DTO lời mời phía nhà tuyển dụng (kèm thẻ ứng viên được mời). */
export function toEmployerInvitationDto(
  invitation: InvitationWithRelations,
  candidate: CandidateListItemDto,
): EmployerInvitationDto {
  return {
    id: invitation.id,
    candidate,
    job: {
      id: invitation.jobId,
      title: invitation.job?.title ?? '',
      slug: invitation.job?.slug ?? '',
    },
    message: invitation.message ?? null,
    status: resolveInvitationStatus(invitation),
    expiresAt: toIso(invitation.expiresAt),
    respondedAt: toIso(invitation.respondedAt),
    createdAt: invitation.createdAt.toISOString(),
  };
}

/** DTO lời mời phía sinh viên (kèm Job Card). */
export function toStudentInvitationDto(invitation: InvitationWithRelations): StudentInvitationDto {
  const job = invitation.job as JobWithRelations;
  return {
    id: invitation.id,
    job: toJobListItemDto(job),
    companyName: job?.company?.name ?? '',
    message: invitation.message ?? null,
    status: resolveInvitationStatus(invitation),
    expiresAt: toIso(invitation.expiresAt),
    respondedAt: toIso(invitation.respondedAt),
    createdAt: invitation.createdAt.toISOString(),
  };
}
