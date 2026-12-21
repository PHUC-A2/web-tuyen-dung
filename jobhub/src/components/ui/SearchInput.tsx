'use client';

import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value?: string;
  onValueChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  containerClassName?: string;
}

/** Ô tìm kiếm có icon và nút xóa nhanh; nhấn Enter để kích hoạt tìm kiếm. */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { value = '', onValueChange, onSearch, placeholder = 'Tìm kiếm...', className, containerClassName, ...props },
  ref,
) {
  const [internal, setInternal] = useState(value);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    setInternal(event.target.value);
    onValueChange?.(event.target.value);
  }

  function handleClear() {
    setInternal('');
    onValueChange?.('');
    onSearch?.('');
  }

  return (
    <div className={cn('relative flex items-center', containerClassName)}>
      <Search className="pointer-events-none absolute left-3 h-[18px] w-[18px] text-text-muted" aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        value={internal}
        placeholder={placeholder}
        onChange={handleChange}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSearch?.(event.currentTarget.value);
        }}
        className={cn(
          'h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 pl-10 text-body text-text-primary',
          'placeholder:text-text-muted transition-colors duration-150 ease-out',
          'hover:border-border-hover focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-primary-100',
          internal ? 'pr-10' : '',
          '[&::-webkit-search-cancel-button]:hidden',
          className,
        )}
        {...props}
      />
      {internal ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Xóa từ khóa tìm kiếm"
          className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-text-muted transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text-secondary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
});
