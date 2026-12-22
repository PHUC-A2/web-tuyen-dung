import type { BadgeVariant } from '@/components/ui';
import type { UserRole, VerificationStatus } from '@/types/enums';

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
