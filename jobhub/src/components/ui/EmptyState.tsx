import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/** Trạng thái rỗng dùng chung: icon tối giản, tiêu đề, mô tả ngắn và CTA nếu có. */
export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-6 py-12 text-center', className)}>
      {icon ? (
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-surface-secondary text-text-muted">
          {icon}
        </span>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="text-h4 font-semibold text-text-primary">{title}</p>
        {description ? <p className="text-body text-text-secondary">{description}</p> : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
