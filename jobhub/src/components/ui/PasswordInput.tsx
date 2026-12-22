'use client';

import { forwardRef, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input, type InputProps } from './Input';

export type PasswordInputProps = Omit<InputProps, 'type' | 'rightIcon'>;

/** Ô nhập mật khẩu dùng chung, kèm nút hiện/ẩn mật khẩu. */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { leftIcon, disabled, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      ref={ref}
      type={visible ? 'text' : 'password'}
      disabled={disabled}
      leftIcon={leftIcon ?? <Lock className="h-[18px] w-[18px]" aria-hidden="true" />}
      rightIcon={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-pressed={visible}
          className={cn(
            'inline-flex h-[26px] w-[26px] items-center justify-center rounded-sm text-text-muted',
            'transition-colors duration-150 ease-out hover:text-text-secondary',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-100',
            'disabled:cursor-not-allowed disabled:text-text-disabled',
          )}
        >
          {visible ? (
            <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      }
      {...props}
    />
  );
});
