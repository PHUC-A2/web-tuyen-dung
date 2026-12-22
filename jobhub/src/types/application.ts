import type { CandidateListItemDto } from './candidate';
import type { ApplicationStatus } from './enums';
import type { JobListItemDto } from './job';

/**
 * DTO đơn ứng tuyển (T14 — UC14/UC15).
 * Phía sinh viên kèm tin tuyển dụng tóm tắt; phía nhà tuyển dụng kèm ứng viên tóm tắt (BR09).
 */

/** Một mốc trong lịch sử chuyển trạng thái đơn ứng tuyển (BR12). */
export interface ApplicationStatusHistoryDto {
  id: number;
  oldStatus: ApplicationStatus | null;
  newStatus: ApplicationStatus;
  note: string | null;
  changedBy: number;
  changedByName: string;
  createdAt: string;
}

/** Đơn ứng tuyển hiển thị cho sinh viên (danh sách "Đơn ứng tuyển của tôi"). */
export interface StudentApplicationDto {
  id: number;
  job: JobListItemDto;
  status: ApplicationStatus;
  coverLetter: string | null;
  resumeId: number | null;
  resumeTitle: string | null;
  appliedAt: string;
  updatedAt: string;
}

/** Đơn ứng tuyển hiển thị cho nhà tuyển dụng (danh sách ứng viên theo tin). */
export interface EmployerApplicationDto {
  id: number;
  candidate: CandidateListItemDto;
  status: ApplicationStatus;
  coverLetter: string | null;
  resumeId: number | null;
  resumeTitle: string | null;
  appliedAt: string;
  updatedAt: string;
}

/** Chi tiết một đơn ứng tuyển kèm lịch sử xử lý. */
export interface ApplicationDetailDto {
  id: number;
  jobId: number;
  jobTitle: string;
  jobSlug: string;
  studentId: number;
  studentName: string;
  status: ApplicationStatus;
  coverLetter: string | null;
  resumeId: number | null;
  resumeTitle: string | null;
  appliedAt: string;
  updatedAt: string;
  history: ApplicationStatusHistoryDto[];
}

/** Bộ lọc danh sách đơn ứng tuyển (dùng chung cho sinh viên & nhà tuyển dụng). */
export interface ApplicationListQuery {
  status?: ApplicationStatus;
  /** Giới hạn theo một tin tuyển dụng (dùng cho trang ứng viên của một tin). */
  jobId?: number;
  page: number;
  pageSize: number;
}

export interface StudentApplicationListDto {
  items: StudentApplicationDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface EmployerApplicationListDto {
  items: EmployerApplicationDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Trạng thái nhà tuyển dụng được phép chuyển tới (UC15). */
export const EMPLOYER_APPLICATION_STATUSES = [
  'REVIEWING',
  'SHORTLISTED',
  'INTERVIEW',
  'ACCEPTED',
  'REJECTED',
] as const;
export type EmployerApplicationStatus = (typeof EMPLOYER_APPLICATION_STATUSES)[number];

/** Trạng thái đơn không thể rút/chuyển tiếp. */
export const CLOSED_APPLICATION_STATUSES: ApplicationStatus[] = [
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
];

/** Nhãn tiếng Việt của trạng thái đơn ứng tuyển (dùng chung Service & UI). */
export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  SUBMITTED: 'Đã ứng tuyển',
  REVIEWING: 'Đang xem xét',
  SHORTLISTED: 'Danh sách ngắn',
  INTERVIEW: 'Phỏng vấn',
  ACCEPTED: 'Trúng tuyển',
  REJECTED: 'Bị từ chối',
  WITHDRAWN: 'Đã rút đơn',
};
