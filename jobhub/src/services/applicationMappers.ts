import type { Application, ApplicationStatusHistory, Resume, User } from '@/models';
import type {
  ApplicationDetailDto,
  ApplicationStatusHistoryDto,
  EmployerApplicationDto,
  StudentApplicationDto,
} from '@/types/application';
import type { CandidateListItemDto } from '@/types/candidate';
import { toJobListItemDto, type JobWithRelations } from './jobMappers';

/**
 * Chuyển model `Application` (kèm quan hệ) sang DTO dùng chung cho T14 (UC14/UC15).
 */

/** Đơn ứng tuyển kèm tin tuyển dụng, CV và sinh viên. */
export type ApplicationWithRelations = Application & {
  job?: JobWithRelations | null;
  resume?: Resume | null;
  student?: User | null;
};

/** Một mốc lịch sử kèm người thực hiện. */
export type HistoryWithChanger = ApplicationStatusHistory & { changer?: User | null };

function toNullableId(value: number | null | undefined): number | null {
  return value ?? null;
}

/** DTO đơn ứng tuyển phía sinh viên (kèm Job Card). */
export function toStudentApplicationDto(application: ApplicationWithRelations): StudentApplicationDto {
  const job = application.job as JobWithRelations;
  return {
    id: application.id,
    job: toJobListItemDto(job),
    status: application.status,
    coverLetter: application.coverLetter ?? null,
    resumeId: toNullableId(application.resumeId),
    resumeTitle: application.resume?.title ?? null,
    appliedAt: application.appliedAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

/** DTO đơn ứng tuyển phía nhà tuyển dụng (kèm Candidate Card — BR09). */
export function toEmployerApplicationDto(
  application: ApplicationWithRelations,
  candidate: CandidateListItemDto,
): EmployerApplicationDto {
  return {
    id: application.id,
    candidate,
    status: application.status,
    coverLetter: application.coverLetter ?? null,
    resumeId: toNullableId(application.resumeId),
    resumeTitle: application.resume?.title ?? null,
    appliedAt: application.appliedAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

export function toApplicationStatusHistoryDto(history: HistoryWithChanger): ApplicationStatusHistoryDto {
  return {
    id: history.id,
    oldStatus: (history.oldStatus as ApplicationStatusHistoryDto['oldStatus']) ?? null,
    newStatus: history.newStatus as ApplicationStatusHistoryDto['newStatus'],
    note: history.note ?? null,
    changedBy: history.changedBy,
    changedByName: history.changer?.fullName ?? 'Hệ thống',
    createdAt: history.createdAt.toISOString(),
  };
}

export function toApplicationDetailDto(
  application: ApplicationWithRelations,
  history: HistoryWithChanger[],
): ApplicationDetailDto {
  return {
    id: application.id,
    jobId: application.jobId,
    jobTitle: application.job?.title ?? '',
    jobSlug: application.job?.slug ?? '',
    studentId: application.studentId,
    studentName: application.student?.fullName ?? '',
    status: application.status,
    coverLetter: application.coverLetter ?? null,
    resumeId: toNullableId(application.resumeId),
    resumeTitle: application.resume?.title ?? null,
    appliedAt: application.appliedAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
    history: history.map(toApplicationStatusHistoryDto),
  };
}
