/**
 * DTO thông báo người dùng (T16 — UC19).
 *
 * Thông báo được sinh tự động từ các sự kiện nghiệp vụ (ứng tuyển, lời mời, xác minh
 * doanh nghiệp) và hiển thị cho sinh viên/nhà tuyển dụng qua chuông thông báo + trang
 * `/notifications`.
 */

/** Một thông báo hiển thị cho người dùng. */
export interface NotificationDto {
  id: number;
  /** Mã loại thông báo (xem `NOTIFICATION_TYPES`). */
  type: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

/** Bộ lọc danh sách thông báo (theo trạng thái đã đọc) và phân trang. */
export interface NotificationListQuery {
  isRead?: boolean;
  page: number;
  pageSize: number;
}

/** Kết quả phân trang danh sách thông báo kèm số lượng chưa đọc (cho badge trên chuông). */
export interface NotificationListDto {
  items: NotificationDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  unreadCount: number;
}
