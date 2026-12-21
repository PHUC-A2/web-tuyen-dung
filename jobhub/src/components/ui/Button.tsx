import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-600 text-text-inverse hover:bg-primary-800 active:bg-primary-900 disabled:bg-primary-disabled-bg disabled:text-primary-disabled-text',
  secondary:
    'bg-surface text-primary-700 border border-border-strong hover:bg-primary-50 hover:border-border-hover active:bg-primary-100 disabled:bg-surface-disabled disabled:text-text-disabled disabled:border-border',
  outline:
    'bg-surface text-text-secondary border border-border-strong hover:bg-surface-hover active:bg-surface-active disabled:bg-surface-disabled disabled:text-text-disabled disabled:border-border',
  ghost:
    'bg-transparent text-text-secondary hover:bg-surface-secondary active:bg-surface-active disabled:bg-transparent disabled:text-text-disabled',
  danger:
    'bg-error text-text-inverse hover:bg-danger-hover active:bg-danger-active disabled:bg-primary-disabled-bg disabled:text-primary-disabled-text',
  link: 'bg-transparent text-text-link h-auto px-0 hover:text-text-link-hover hover:underline underline-offset-4 disabled:text-text-disabled',
};

const sizeStyles: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-caption gap-1.5',
  sm: 'h-[34px] px-3 text-body-sm gap-1.5',
  md: 'h-10 px-4 text-body gap-2',
  lg: 'h-11 px-5 text-[15px] gap-2',
  xl: 'h-12 px-6 text-body-lg gap-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  /** Nút chỉ có icon (bắt buộc truyền `aria-label` để đảm bảo accessibility). */
  iconOnly?: boolean;
}

/** Nút hành động dùng chung với đầy đủ trạng thái: default/hover/active/focus/disabled/loading. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    iconOnly = false,
    className,
    children,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap rounded-md font-semibold',
        'transition-colors duration-[175ms] ease-out disabled:cursor-not-allowed',
        sizeStyles[size],
        variantStyles[variant],
        fullWidth && 'w-full',
        iconOnly && 'aspect-square px-0',
        className,
      )}
      {...props}
    >
      {isLoading ? <Spinner size="sm" label={null} className="shrink-0" /> : null}
      {!isLoading && leftIcon ? <span className="inline-flex shrink-0">{leftIcon}</span> : null}
      {children ? <span className="truncate">{children}</span> : null}
      {!isLoading && rightIcon ? <span className="inline-flex shrink-0">{rightIcon}</span> : null}
    </button>
  );
});
