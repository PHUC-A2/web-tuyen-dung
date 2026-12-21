'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  siblingCount?: number;
  className?: string;
}

function buildPages(current: number, total: number, siblings: number): (number | 'ellipsis')[] {
  const totalNumbers = siblings * 2 + 5;
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const left = Math.max(current - siblings, 2);
  const right = Math.min(current + siblings, total - 1);
  const pages: (number | 'ellipsis')[] = [1];
  if (left > 2) pages.push('ellipsis');
  for (let i = left; i <= right; i += 1) pages.push(i);
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

/** Phân trang dùng chung; nút active dùng Primary, disabled thể hiện rõ. */
export function Pagination({ page, totalPages, onChange, siblingCount = 1, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = buildPages(page, totalPages, siblingCount);
  const baseButton =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-body-sm font-medium transition-colors duration-150 ease-out';

  return (
    <nav aria-label="Phân trang" className={cn('flex items-center gap-1.5', className)}>
      <button
        type="button"
        aria-label="Trang trước"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={cn(
          baseButton,
          'border-border bg-surface text-text-secondary hover:bg-surface-hover disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-surface',
        )}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      {pages.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="inline-flex h-9 min-w-9 items-center justify-center text-text-muted">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onChange(item)}
            className={cn(
              baseButton,
              item === page
                ? 'border-primary-600 bg-primary-600 text-text-inverse'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover',
            )}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        aria-label="Trang sau"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className={cn(
          baseButton,
          'border-border bg-surface text-text-secondary hover:bg-surface-hover disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-surface',
        )}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
