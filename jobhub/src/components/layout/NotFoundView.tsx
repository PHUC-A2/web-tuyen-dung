'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Compass, House } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';
import { cn } from '@/lib/utils';

export interface NotFoundViewProps {
  /** Tiêu đề thông điệp 404 (mặc định dùng chung cho toàn hệ thống). */
  title?: string;
  /** Mô tả ngắn giải thích vì sao không tìm thấy. */
  description?: string;
  /** Hành động chính — nhãn + đường dẫn điều hướng. */
  primaryAction?: { label: string; href: string };
  /** Hành động phụ (tùy chọn). */
  secondaryAction?: { label: string; href: string };
  className?: string;
}

/**
 * Giao diện 404 dùng chung cho toàn hệ thống (đồng bộ Design System).
 * Dùng cho cả `not-found.tsx` ở root lẫn theo từng khu vực (admin/portal/client).
 */
export function NotFoundView({
  title = 'Không tìm thấy trang',
  description = 'Đường dẫn bạn truy cập không tồn tại hoặc đã bị di chuyển.',
  primaryAction = { label: 'Về trang chủ', href: '/' },
  secondaryAction,
  className,
}: NotFoundViewProps) {
  const router = useRouter();

  return (
    <Card padding="none" className={cn('mx-auto w-full max-w-xl', className)}>
      <div className="flex flex-col items-center gap-2 px-6 pt-10">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </span>
        <span className="text-caption font-semibold uppercase tracking-wider text-primary-700">Lỗi 404</span>
      </div>
      <EmptyState
        title={title}
        description={description}
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              leftIcon={<House className="h-4 w-4" aria-hidden="true" />}
              onClick={() => router.push(primaryAction.href)}
            >
              {primaryAction.label}
            </Button>
            {secondaryAction ? (
              <Button
                variant="outline"
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                onClick={() => router.push(secondaryAction.href)}
              >
                {secondaryAction.label}
              </Button>
            ) : null}
          </div>
        }
      />
    </Card>
  );
}
