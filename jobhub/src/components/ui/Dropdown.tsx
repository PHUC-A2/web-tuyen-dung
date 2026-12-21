'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { dropdownVariants } from '@/lib/motion';

export interface DropdownItem {
  key: string;
  label: string;
  icon?: ReactNode;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export type DropdownAlign = 'left' | 'right';

export interface DropdownProps {
  trigger: ReactNode;
  items: DropdownItem[];
  align?: DropdownAlign;
  className?: string;
  menuClassName?: string;
}

/** Menu xổ xuống dùng chung; đóng khi click ngoài hoặc nhấn Escape. */
export function Dropdown({ trigger, items, align = 'left', className, menuClassName }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center"
      >
        {trigger}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              'absolute top-full z-40 mt-2 min-w-[200px] origin-top rounded-md border border-border bg-surface p-1 shadow-lg',
              align === 'right' ? 'right-0' : 'left-0',
              menuClassName,
            )}
          >
            {items.map((item) => {
              const itemClass = cn(
                'flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-body transition-colors duration-150 ease-out',
                item.disabled
                  ? 'cursor-not-allowed text-text-disabled'
                  : item.danger
                    ? 'text-error hover:bg-error-bg'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-primary-700',
              );

              if (item.href && !item.disabled) {
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    role="menuitem"
                    className={itemClass}
                    onClick={() => setOpen(false)}
                  >
                    {item.icon ? <span className="inline-flex shrink-0">{item.icon}</span> : null}
                    <span>{item.label}</span>
                  </Link>
                );
              }

              return (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    if (item.disabled) return;
                    item.onClick?.();
                    setOpen(false);
                  }}
                  className={itemClass}
                >
                  {item.icon ? <span className="inline-flex shrink-0">{item.icon}</span> : null}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
