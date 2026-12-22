import type { CandidateListItemDto } from './candidate';
import type { InvitationStatus } from './enums';
import type { JobListItemDto } from './job';

/**
 * DTO lời mời ứng tuyển (T15.2/T15.3 — UC17/UC18).
 *
 * Lời mời luôn gắn với một tin tuyển dụng cụ thể (BR10); chấp nhận lời mời KHÔNG đồng
 * nghĩa với được tuyển (HR vẫn phải xét duyệt đơn ứng tuyển — BR11).
 */

/** Lời mời hiển thị cho nhà tuyển dụng (kèm thẻ ứng viên được mời). */
export interface EmployerInvitationDto {
  id: number;
  candidate: CandidateListItemDto;
  job: {
    id: number;
    title: string;
    slug: string;
  };
  message: string | null;
  status: InvitationStatus;
  expiresAt: string | null;
  respondedAt: string | null;
  createdAt: string;
}

/** Lời mời hiển thị cho sinh viên (kèm tin tuyển dụng tóm tắt). */
export interface StudentInvitationDto {
  id: number;
  job: JobListItemDto;
  companyName: string;
  message: string | null;
  status: InvitationStatus;
  expiresAt: string | null;
  respondedAt: string | null;
  createdAt: string;
}

/** Bộ lọc danh sách lời mời (theo trạng thái) và phân trang. */
export interface InvitationListQuery {
  status?: InvitationStatus;
  page: number;
  pageSize: number;
}

/** Kết quả phân trang danh sách lời mời (dùng chung cho hai phía). */
export interface InvitationListDto<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Nhãn tiếng Việt của trạng thái lời mời ứng tuyển (dùng chung Service & UI). */
export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  PENDING: 'Chờ phản hồi',
  ACCEPTED: 'Đã chấp nhận',
  DECLINED: 'Đã từ chối',
  CANCELLED: 'Đã thu hồi',
  EXPIRED: 'Hết hạn',
};

/** Trạng thái lời mời mà sinh viên còn có thể phản hồi. */
export const RESPONDABLE_INVITATION_STATUSES: InvitationStatus[] = ['PENDING'];
