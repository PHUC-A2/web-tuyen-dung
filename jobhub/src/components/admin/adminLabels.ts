import type { BadgeVariant } from '@/components/ui';
import type { ReportStatus, ReportTargetType, UserRole, VerificationStatus } from '@/types/enums';
import type { CatalogType } from '@/types/catalog';

/** Định dạng ngày `dd/mm/yyyy` cho khu vực quản trị. */
export function formatAdminDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Định dạng ngày giờ `dd/mm/yyyy hh:mm` cho khu vực quản trị. */
export function formatAdminDateTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Màu badge theo vai trò tài khoản. */
export const ADMIN_ROLE_BADGE_VARIANT: Record<UserRole, BadgeVariant> = {
  STUDENT: 'info',
  EMPLOYER: 'primary',
  ADMIN: 'warning',
};

/** Nhãn tiếng Việt của trạng thái xác minh doanh nghiệp. */
export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  PENDING: 'Chờ xác minh',
  VERIFIED: 'Đã xác minh',
  REJECTED: 'Từ chối',
};

/** Nhãn tiếng Việt của trạng thái báo cáo vi phạm (T19.2 / UC25). */
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: 'Chờ xử lý',
  PROCESSING: 'Đang xử lý',
  RESOLVED: 'Đã xử lý',
  REJECTED: 'Bác bỏ',
};

/** Màu badge theo trạng thái báo cáo vi phạm. */
export const REPORT_STATUS_BADGE_VARIANT: Record<ReportStatus, BadgeVariant> = {
  PENDING: 'warning',
  PROCESSING: 'info',
  RESOLVED: 'success',
  REJECTED: 'neutral',
};

/** Nhãn tiếng Việt của loại đối tượng bị báo cáo. */
export const REPORT_TARGET_TYPE_LABELS: Record<ReportTargetType, string> = {
  USER: 'Người dùng',
  COMPANY: 'Doanh nghiệp',
  JOB: 'Tin tuyển dụng',
};

/** Thuộc tính hiển thị/biểu mẫu khác nhau theo từng loại danh mục (T18.2 / UC23). */
export interface CatalogTypeMeta {
  /** Tiêu đề danh sách, ví dụ "Trường học". */
  label: string;
  /** Danh từ số ít dùng trong câu, ví dụ "trường học". */
  singular: string;
  /** Có trường `code` (mã danh mục)? */
  hasCode: boolean;
  /** Có trường `category` (nhóm kỹ năng)? */
  hasCategory: boolean;
  /** Có trường `description` (mô tả)? */
  hasDescription: boolean;
  /** Có trường `address`/`province` (địa chỉ)? */
  hasAddress: boolean;
  /** Độ dài tối đa của `name`. */
  nameMaxLength: number;
}

export const CATALOG_TYPE_META: Record<CatalogType, CatalogTypeMeta> = {
  universities: {
    label: 'Trường học',
    singular: 'trường học',
    hasCode: true,
    hasCategory: false,
    hasDescription: false,
    hasAddress: true,
    nameMaxLength: 255,
  },
  majors: {
    label: 'Ngành học',
    singular: 'ngành học',
    hasCode: true,
    hasCategory: false,
    hasDescription: true,
    hasAddress: false,
    nameMaxLength: 150,
  },
  skills: {
    label: 'Kỹ năng',
    singular: 'kỹ năng',
    hasCode: false,
    hasCategory: true,
    hasDescription: true,
    hasAddress: false,
    nameMaxLength: 150,
  },
  industries: {
    label: 'Lĩnh vực',
    singular: 'lĩnh vực',
    hasCode: false,
    hasCategory: false,
    hasDescription: true,
    hasAddress: false,
    nameMaxLength: 150,
  },
};

/** Nhãn tiếng Việt cho hành động trong nhật ký hệ thống (T20.2 / UC26, BR13). */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  AUTH_REGISTER: 'Đăng ký tài khoản',
  AUTH_EMAIL_VERIFIED: 'Xác thực email',
  AUTH_LOGIN_SUCCESS: 'Đăng nhập thành công',
  AUTH_LOGIN_FAILED: 'Đăng nhập thất bại',
  AUTH_LOGIN_BLOCKED: 'Đăng nhập bị chặn',
  AUTH_LOGOUT: 'Đăng xuất',
  AUTH_LOGOUT_ALL: 'Đăng xuất mọi thiết bị',
  AUTH_PASSWORD_CHANGED: 'Đổi mật khẩu',
  AUTH_PASSWORD_RESET_REQUESTED: 'Yêu cầu đặt lại mật khẩu',
  AUTH_PASSWORD_RESET: 'Đặt lại mật khẩu',
  COMPANY_VERIFICATION_SUBMITTED: 'Gửi hồ sơ xác minh doanh nghiệp',
  COMPANY_VERIFIED: 'Xác minh doanh nghiệp',
  COMPANY_REJECTED: 'Từ chối xác minh doanh nghiệp',
  COMPANY_LOCKED: 'Khóa doanh nghiệp',
  COMPANY_UNLOCKED: 'Mở khóa doanh nghiệp',
  ADMIN_USER_UPDATED: 'Cập nhật thông tin tài khoản',
  ADMIN_USER_LOCKED: 'Khóa tài khoản',
  ADMIN_USER_UNLOCKED: 'Mở khóa tài khoản',
  JOB_CREATED: 'Tạo tin tuyển dụng',
  JOB_UPDATED: 'Cập nhật tin tuyển dụng',
  JOB_SUBMITTED: 'Gửi duyệt tin tuyển dụng',
  JOB_APPROVED: 'Duyệt tin tuyển dụng',
  JOB_REJECTED: 'Từ chối tin tuyển dụng',
  CATALOG_CREATED: 'Thêm danh mục',
  CATALOG_UPDATED: 'Cập nhật danh mục',
  CATALOG_DEACTIVATED: 'Ngừng hoạt động danh mục',
  CATALOG_DELETED: 'Xóa danh mục',
  MATCHING_CONFIG_UPDATED: 'Cập nhật cấu hình Matching',
  MATCHING_RECALCULATED: 'Tính lại điểm Matching',
  REPORT_RESOLVED: 'Xử lý báo cáo vi phạm',
  REPORT_REJECTED: 'Bác bỏ báo cáo vi phạm',
};

/** Nhãn hiển thị của một hành động nhật ký; giữ nguyên mã nếu chưa có nhãn. */
export function formatAuditAction(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

/** Nhãn tiếng Việt cho loại đối tượng trong nhật ký (`audit_logs.entity_type`). */
export const AUDIT_ENTITY_TYPE_LABELS: Record<string, string> = {
  user: 'Tài khoản',
  company: 'Doanh nghiệp',
  job: 'Tin tuyển dụng',
  report: 'Báo cáo vi phạm',
  university: 'Trường học',
  major: 'Ngành học',
  skill: 'Kỹ năng',
  industry: 'Lĩnh vực',
  matching_configuration: 'Cấu hình Matching',
};

/** Nhãn hiển thị của loại đối tượng nhật ký; trả về `—` khi không có. */
export function formatAuditEntityType(entityType: string | null): string {
  if (!entityType) return '—';
  return AUDIT_ENTITY_TYPE_LABELS[entityType] ?? entityType;
}
