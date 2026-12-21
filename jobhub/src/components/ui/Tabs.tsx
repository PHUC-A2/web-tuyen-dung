'use client';

import { useId, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { EASE_OUT, DURATION } from '@/lib/motion';

export interface TabItem {
  key: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (key: string) => void;
  className?: string;
}

/** Dãy tab với chỉ báo trượt theo token animation; hỗ trợ bàn phím. */
export function Tabs({ items, value, onChange, className }: TabsProps) {
  const layoutId = useId();

  return (
    <div role="tablist" className={cn('flex items-center gap-1 border-b border-border', className)}>
      {items.map((item) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => !item.disabled && onChange(item.key)}
            className={cn(
              'relative inline-flex items-center gap-2 px-4 py-3 text-body font-medium transition-colors duration-150 ease-out',
              item.disabled
                ? 'cursor-not-allowed text-text-disabled'
                : active
                  ? 'text-primary-700'
                  : 'text-text-secondary hover:text-primary-700',
            )}
          >
            {item.icon ? <span className="inline-flex shrink-0">{item.icon}</span> : null}
            {item.label}
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary-600"
                transition={{ duration: DURATION.hover, ease: EASE_OUT }}
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
