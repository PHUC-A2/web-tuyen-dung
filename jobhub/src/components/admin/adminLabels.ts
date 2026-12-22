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
