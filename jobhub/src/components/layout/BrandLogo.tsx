import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BrandLogoProps {
  /** Ẩn phần chữ, chỉ hiển thị biểu tượng (dùng cho sidebar thu gọn). */
  compact?: boolean;
  className?: string;
}

/** Nhận diện thương hiệu: biểu tượng + tên nền tảng, liên kết về trang chủ. */
export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label="Student Career Connect — Trang chủ"
      className={cn('inline-flex items-center gap-2.5', className)}
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-text-inverse">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact ? (
        <span className="text-h4 font-bold leading-none tracking-tight text-text-primary">
          Student<span className="text-primary-700">Career</span>
        </span>
      ) : null}
    </Link>
  );
}
