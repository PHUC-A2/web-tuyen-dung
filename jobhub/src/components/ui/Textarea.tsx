'use client';

import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

/** Vùng nhập văn bản nhiều dòng, đồng bộ phong cách với Input. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, containerClassName, className, id, required, rows = 4, ...props },
  ref,
) {
  const autoId = useId();
  const textareaId = id ?? autoId;
  const descriptionId = error || hint ? `${textareaId}-description` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={textareaId} className="text-body-sm font-medium text-text-secondary">
          {label}
          {required ? <span className="ml-0.5 text-error">*</span> : null}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptionId}
        className={cn(
          'w-full resize-y rounded-md border bg-surface px-3 py-2.5 text-body text-text-primary',
          'placeholder:text-text-muted transition-colors duration-150 ease-out',
          'focus:outline-none focus:ring-2',
          'disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-disabled',
          error
            ? 'border-border-error focus:border-border-error focus:ring-error-bg'
            : 'border-border-strong hover:border-border-hover focus:border-border-focus focus:ring-primary-100',
          className,
        )}
        {...props}
      />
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
