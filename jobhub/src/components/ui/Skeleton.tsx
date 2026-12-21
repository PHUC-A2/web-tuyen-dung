import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  circle?: boolean;
}

/** Khối xương tải dữ liệu; giữ nguyên cấu trúc bố cục trong lúc tải. */
export function Skeleton({ circle = false, className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse bg-surface-secondary', circle ? 'rounded-full' : 'rounded-md', className)}
      aria-hidden="true"
      {...props}
    />
  );
}

export interface SkeletonTextProps {
  lines?: number;
  className?: string;
}

/** Nhiều dòng xương cho đoạn văn bản. */
export function SkeletonText({ lines = 3, className }: SkeletonTextProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={cn('h-4', index === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}
