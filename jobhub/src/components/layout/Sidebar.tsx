'use client';

import Link from 'next/link';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Tooltip } from '@/components/ui';
import { BrandLogo } from './BrandLogo';
import type { SidebarNavGroup } from './nav-config';
import { cn } from '@/lib/utils';

export interface SidebarNavProps {
  groups: SidebarNavGroup[];
  activeKey?: string;
  /** Thu gọn: chỉ hiện icon + tooltip. */
  collapsed?: boolean;
  onNavigate?: () => void;
  className?: string;
}

/** Danh sách menu sidebar (dùng lại cho cả sidebar desktop và drawer mobile). */
export function SidebarNav({ groups, activeKey, collapsed = false, onNavigate, className }: SidebarNavProps) {
  return (
    <nav aria-label="Điều hướng dashboard" className={cn('flex flex-col gap-1', className)}>
      {groups.map((group) => (
        <div key={group.title ?? group.items[0]?.key} className="flex flex-col gap-0.5">
          {group.title && !collapsed ? (
            <p className="px-3 pb-1 pt-3 text-caption font-semibold uppercase tracking-wide text-text-muted">
              {group.title}
            </p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = item.key === activeKey;

              const link = (
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={onNavigate}
                  className={cn(
                    'flex h-11 items-center gap-3 rounded-md text-body font-medium',
                    'transition-colors duration-150 ease-out',
                    collapsed ? 'justify-center px-0' : 'px-3',
                    active
                      ? 'bg-primary-50 font-semibold text-primary-700'
                      : 'text-text-secondary hover:bg-surface-hover hover:text-primary-700',
                  )}
                >
                  <Icon
                    className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-primary-600' : 'text-text-tertiary')}
                    aria-hidden="true"
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </Link>
              );

              return (
                <li key={item.key}>
                  {collapsed ? (
                    <Tooltip content={item.label} position="right" className="w-full">
                      {link}
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export interface SidebarProps extends SidebarNavProps {
  /** Hiện nút thu gọn/mở rộng trên header. */
  showCollapseButton?: boolean;
  onToggleCollapse?: () => void;
  /** Ẩn header (logo + nút thu gọn) khi sidebar nằm trong drawer đã có tiêu đề. */
  hideHeader?: boolean;
  footer?: React.ReactNode;
}

/** Sidebar dashboard: nền trắng, border phải, rộng 248px (thu gọn 72px). */
export function Sidebar({
  groups,
  activeKey,
  collapsed = false,
  onNavigate,
  showCollapseButton = false,
  onToggleCollapse,
  hideHeader = false,
  footer,
  className,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-border bg-surface',
        'transition-[width] duration-200 ease-out',
        collapsed ? 'w-[72px]' : 'w-[248px]',
        className,
      )}
    >
      {!hideHeader ? (
        <div
          className={cn(
            'flex h-[72px] shrink-0 items-center border-b border-border-light',
            collapsed ? 'justify-center px-2' : 'justify-between px-4',
          )}
        >
          <BrandLogo compact={collapsed} />
          {showCollapseButton && !collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Thu gọn menu"
              aria-expanded
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700"
            >
              <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {showCollapseButton && collapsed ? (
        <div className="flex shrink-0 justify-center py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Mở rộng menu"
            aria-expanded={false}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700"
          >
            <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto px-2 py-2">
        <SidebarNav groups={groups} activeKey={activeKey} collapsed={collapsed} onNavigate={onNavigate} />
      </div>

      {footer ? <div className="shrink-0 border-t border-border-light p-2">{footer}</div> : null}
    </aside>
  );
}
