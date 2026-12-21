import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type CardVariant = 'standard' | 'interactive' | 'highlighted' | 'statistic';

const variantStyles: Record<CardVariant, string> = {
  standard: 'bg-surface border border-border shadow-sm',
  interactive:
    'bg-surface border border-border shadow-sm transition-[border-color,box-shadow] duration-200 ease-out hover:border-border-hover hover:shadow-md',
  highlighted: 'bg-primary-50 border border-primary-200 shadow-xs',
  statistic: 'bg-surface border border-border shadow-sm',
};

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

const paddingStyles: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
}

/** Card dùng chung với 4 biến thể: Standard, Interactive, Highlighted, Statistic. */
export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { variant = 'standard', padding = 'md', className, children, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cn('rounded-lg', variantStyles[variant], paddingStyles[padding], className)} {...props}>
      {children}
    </div>
  );
});

export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-col gap-1', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-h4 font-semibold text-text-primary', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-body-sm text-text-secondary', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('text-body text-text-secondary', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('mt-4 flex items-center gap-3 border-t border-border pt-4', className)} {...props}>
      {children}
    </div>
  );
}

export interface StatisticCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: string;
}

/** Card thống kê: icon nằm trong vùng nền nhạt, số liệu nổi bật. */
export function StatisticCard({ label, value, icon, hint, className, ...props }: StatisticCardProps) {
  return (
    <Card variant="statistic" className={cn('flex items-center gap-4', className)} {...props}>
      {icon ? (
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
          {icon}
        </span>
      ) : null}
      <div className="flex flex-col gap-0.5">
        <span className="text-body-sm text-text-secondary">{label}</span>
        <span className="text-h2 font-bold leading-tight text-text-primary">{value}</span>
        {hint ? <span className="text-caption text-text-tertiary">{hint}</span> : null}
      </div>
    </Card>
  );
}
