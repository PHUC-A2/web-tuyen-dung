import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: string;
}

/** Ô chọn dùng chung; trạng thái được chọn dùng Primary 600 theo q-ui.md. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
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
          type="checkbox"
          disabled={disabled}
          className={cn(
            'peer h-5 w-5 appearance-none rounded-xs border border-border-strong bg-surface',
            'transition-colors duration-150 ease-out',
            'checked:border-primary-600 checked:bg-primary-600',
            'hover:border-border-hover',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
            'disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-disabled',
          )}
          {...props}
        />
        <Check
          className="pointer-events-none absolute h-3.5 w-3.5 text-text-inverse opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden="true"
        />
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
