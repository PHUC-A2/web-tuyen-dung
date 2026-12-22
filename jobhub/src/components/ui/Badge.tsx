import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'neutral';

const variantStyles: Record<BadgeVariant, string> = {
  primary: 'bg-badge-primary-bg text-badge-primary-text border-primary-200',
  success: 'bg-success-bg text-success border-success/30',
  warning: 'bg-warning-bg text-warning border-warning/30',
  error: 'bg-error-bg text-error border-error/30',
  info: 'bg-info-bg text-info border-info/30',
  neutral: 'bg-neutral-bg text-neutral border-border',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: ReactNode;
}

/** Nhãn nhỏ dùng chung; màu lấy đúng từ bảng Badge/Status trong q-ui.md. */
export function Badge({ variant = 'neutral', icon, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-caption font-semibold',
        variantStyles[variant],
        className,
      )}
      {...props}
    >
      {icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
      {children}
    </span>
  );
}

/** Ánh xạ trạng thái nghiệp vụ → màu Semantic (không tự tạo màu trạng thái mới). */
const STATUS_VARIANT: Record<string, BadgeVariant> = {
  ACTIVE: 'success',
  VERIFIED: 'success',
  PUBLISHED: 'success',
  ACCEPTED: 'success',
  APPROVED: 'success',
  CONFIRMED: 'success',
  PENDING: 'warning',
  PENDING_EMAIL: 'warning',
  PENDING_APPROVAL: 'warning',
  SUBMITTED: 'info',
  REVIEWING: 'info',
  SHORTLISTED: 'info',
  PROCESSING: 'info',
  INTERVIEW: 'primary',
  REJECTED: 'error',
  LOCKED: 'error',
  DISABLED: 'error',
  DRAFT: 'neutral',
  CLOSED: 'neutral',
  EXPIRED: 'neutral',
  WITHDRAWN: 'neutral',
  ARCHIVED: 'neutral',
};

/** Nhãn tiếng Việt cho các trạng thái nghiệp vụ phổ biến (nội dung hiển thị = tiếng Việt). */
const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Đang hoạt động',
  PENDING: 'Chờ xử lý',
  PENDING_EMAIL: 'Chờ xác thực email',
  PENDING_APPROVAL: 'Chờ duyệt',
  PUBLISHED: 'Đã đăng',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Bị từ chối',
  RESOLVED: 'Đã xử lý',
  PROCESSING: 'Đang xử lý',
  CLOSED: 'Đã đóng',
  EXPIRED: 'Hết hạn',
  DRAFT: 'Bản nháp',
  LOCKED: 'Đã khóa',
  DISABLED: 'Vô hiệu hóa',
  VERIFIED: 'Đã xác minh',
  SUBMITTED: 'Đã ứng tuyển',
  REVIEWING: 'Đang xem xét',
  SHORTLISTED: 'Danh sách ngắn',
  INTERVIEW: 'Phỏng vấn',
  ACCEPTED: 'Trúng tuyển',
  WITHDRAWN: 'Đã rút',
  ARCHIVED: 'Lưu trữ',
  CONFIRMED: 'Đã xác nhận',
};

export interface StatusBadgeProps extends Omit<BadgeProps, 'variant' | 'children'> {
  status: string;
  /** Ghi đè nhãn hiển thị mặc định. */
  label?: string;
}

/** Badge trạng thái: tự chọn màu Semantic và nhãn tiếng Việt theo mã trạng thái. */
export function StatusBadge({ status, label, ...props }: StatusBadgeProps) {
  const variant = STATUS_VARIANT[status] ?? 'neutral';
  return (
    <Badge variant={variant} {...props}>
      {label ?? STATUS_LABEL[status] ?? status}
    </Badge>
  );
}
