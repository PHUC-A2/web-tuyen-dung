import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg';

const sizeStyles: Record<SpinnerSize, string> = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-[18px] w-[18px]',
  lg: 'h-6 w-6',
};

export interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
  /** Nhãn cho trình đọc màn hình; truyền `null` khi spinner đã nằm cạnh mô tả trạng thái. */
  label?: string | null;
}

/** Vòng xoay tải dữ liệu (dùng cho button đang xử lý, vùng nội dung đang tải). */
export function Spinner({ size = 'sm', className, label = 'Đang tải' }: SpinnerProps) {
  return (
    <span className="inline-flex items-center" role="status" aria-live="polite">
      <LoaderCircle className={cn('animate-spin', sizeStyles[size], className)} aria-hidden="true" />
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
