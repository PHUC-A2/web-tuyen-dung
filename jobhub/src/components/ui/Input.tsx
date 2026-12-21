'use client';

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  containerClassName?: string;
}

/** Ô nhập liệu dùng chung: đủ trạng thái default/hover/focus/error/success/disabled. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, leftIcon, rightIcon, containerClassName, className, id, required, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descriptionId = error || hint ? `${inputId}-description` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="text-body-sm font-medium text-text-secondary">
          {label}
          {required ? <span className="ml-0.5 text-error">*</span> : null}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {leftIcon ? (
          <span className="pointer-events-none absolute left-3 inline-flex text-text-muted">{leftIcon}</span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptionId}
          className={cn(
            'h-[42px] w-full rounded-md border bg-surface px-3 text-body text-text-primary',
            'placeholder:text-text-muted transition-colors duration-150 ease-out',
            'focus:outline-none focus:ring-2',
            'disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-disabled',
            error
              ? 'border-border-error focus:border-border-error focus:ring-error-bg'
              : 'border-border-strong hover:border-border-hover focus:border-border-focus focus:ring-primary-100',
            leftIcon && 'pl-10',
            rightIcon && 'pr-10',
            className,
          )}
          {...props}
        />
        {rightIcon ? <span className="absolute right-3 inline-flex text-text-muted">{rightIcon}</span> : null}
      </div>
      {error ? (
        <p id={descriptionId} className="text-body-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="text-body-sm text-text-tertiary">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
