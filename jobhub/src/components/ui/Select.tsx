'use client';

import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  options?: SelectOption[];
  containerClassName?: string;
}

/** Hộp chọn dùng chung, đồng bộ màu Primary và trạng thái với Input. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    error,
    hint,
    placeholder,
    options,
    containerClassName,
    className,
    id,
    required,
    children,
    ...props
  },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const descriptionId = error || hint ? `${selectId}-description` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={selectId} className="text-body-sm font-medium text-text-secondary">
          {label}
          {required ? <span className="ml-0.5 text-error">*</span> : null}
        </label>
      ) : null}
      <div className="relative flex items-center">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptionId}
          className={cn(
            'h-[42px] w-full appearance-none rounded-md border bg-surface px-3 pr-10 text-body text-text-primary',
            'transition-colors duration-150 ease-out focus:outline-none focus:ring-2',
            'disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-disabled',
            error
              ? 'border-border-error focus:border-border-error focus:ring-error-bg'
              : 'border-border-strong hover:border-border-hover focus:border-border-focus focus:ring-primary-100',
            className,
          )}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options
            ? options.map((option) => (
                <option key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 h-[18px] w-[18px] text-text-muted"
          aria-hidden="true"
        />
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
