import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: string;
}

/** Nút chọn đơn dùng chung; đồng bộ màu Primary và kích thước vùng thao tác thuận tiện trên mobile. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, description, className, disabled, ...props },
  ref,
) {
  return (
    <label
      className={cn(
        'inline-flex items-start gap-2.5',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        className,
      )}
    >
      <span className="relative mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          ref={ref}
          type="radio"
          disabled={disabled}
          className={cn(
            'peer h-5 w-5 appearance-none rounded-full border border-border-strong bg-surface',
            'transition-colors duration-150 ease-out',
            'checked:border-primary-600',
            'hover:border-border-hover',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
            'disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-disabled',
          )}
          {...props}
        />
        <span className="pointer-events-none absolute h-2.5 w-2.5 rounded-full bg-primary-600 opacity-0 peer-checked:opacity-100" />
      </span>
      {label || description ? (
        <span className="flex flex-col gap-0.5">
          {label ? <span className="text-body leading-5 text-text-primary">{label}</span> : null}
          {description ? <span className="text-body-sm text-text-tertiary">{description}</span> : null}
        </span>
      ) : null}
    </label>
  );
});
