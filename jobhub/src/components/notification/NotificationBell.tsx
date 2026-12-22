'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { Button, EmptyState, useToast } from '@/components/ui';
import { useAuth } from '@/components/shared';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { dropdownVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { NotificationDto, NotificationListDto } from '@/types/notification';
import { formatNotificationTime, notificationIcon } from './notificationMeta';

/** Số thông báo xem trước trong dropdown của chuông. */
const PREVIEW_SIZE = 6;

/**
 * Chuông thông báo trên Header/Dashboard (T16.2 / UC19): badge số chưa đọc, dropdown danh
 * sách xem trước, click điều hướng tới liên kết và đánh dấu đã đọc.
 */
export function NotificationBell({ className }: { className?: string }) {
  const router = useRouter();
  const toast = useToast();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<NotificationListDto | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Nạp danh sách xem trước + số chưa đọc khi có phiên đăng nhập.
  useEffect(() => {
    if (!user) return;
    let active = true;
    void apiRequest<NotificationListDto>(`/api/notifications?pageSize=${PREVIEW_SIZE}`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        // Chuông không được làm gián đoạn các luồng chính khi API lỗi.
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Làm mới danh sách khi mở chuông để phản ánh thông báo mới mà không cần tải lại trang.
  function handleToggle() {
    if (!open) {
      void apiRequest<NotificationListDto>(`/api/notifications?pageSize=${PREVIEW_SIZE}`)
        .then((result) => setData(result))
        .catch(() => {
          // Giữ nguyên danh sách đã có nếu làm mới thất bại.
        });
    }
    setOpen((prev) => !prev);
  }

  // Đóng dropdown khi click ra ngoài hoặc nhấn Escape.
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

  if (isAuthLoading || !user) return null;

  const unreadCount = data?.unreadCount ?? 0;
  const items = data?.items ?? [];

  async function handleSelect(item: NotificationDto) {
    setOpen(false);
    if (!item.isRead) {
      const readAt = new Date().toISOString();
      setData((prev) =>
        prev
          ? {
              ...prev,
              unreadCount: Math.max(0, prev.unreadCount - 1),
              items: prev.items.map((entry) =>
                entry.id === item.id ? { ...entry, isRead: true, readAt } : entry,
              ),
            }
          : prev,
      );
      try {
        await apiRequest(`/api/notifications/${item.id}/read`, { method: 'PUT' });
      } catch {
        // Điều hướng vẫn tiếp tục dù việc đánh dấu đã đọc thất bại.
      }
    }

    if (item.linkUrl) router.push(item.linkUrl);
    else router.refresh();
  }

  async function handleMarkAll() {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PUT' });
      const readAt = new Date().toISOString();
      setData((prev) =>
        prev
          ? {
              ...prev,
              unreadCount: 0,
              items: prev.items.map((entry) => ({ ...entry, isRead: true, readAt })),
            }
          : prev,
      );
      toast.success('Đã đánh dấu tất cả là đã đọc');
    } catch (error) {
      toast.error(
        'Thao tác thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    }
  }

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      <button
        type="button"
        aria-label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={handleToggle}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute right-1.5 top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-error px-1 text-caption font-semibold leading-[18px] text-text-inverse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute right-0 top-full z-40 mt-2 w-[360px] max-w-[calc(100vw-2rem)] origin-top overflow-hidden rounded-md border border-border bg-surface shadow-lg"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-light px-4 py-3">
              <span className="text-body font-semibold text-text-primary">Thông báo</span>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  className="inline-flex items-center gap-1 text-caption font-medium text-primary-700 transition-colors duration-150 ease-out hover:text-primary-800"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Đánh dấu tất cả đã đọc
                </button>
              ) : null}
            </div>

            {items.length === 0 ? (
              <EmptyState
                icon={<Bell className="h-5 w-5" aria-hidden="true" />}
                title="Chưa có thông báo"
                description="Cập nhật về ứng tuyển và lời mời sẽ hiển thị tại đây."
              />
            ) : (
              <ul className="max-h-[360px] overflow-y-auto py-1">
                {items.map((item) => {
                  const Icon = notificationIcon(item.type);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item)}
                        className={cn(
                          'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-150 ease-out hover:bg-surface-hover',
                          !item.isRead && 'bg-primary-50/60',
                        )}
                      >
                        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-text-secondary">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span
                            className={cn(
                              'truncate text-body-sm',
                              item.isRead ? 'font-medium text-text-secondary' : 'font-semibold text-text-primary',
                            )}
                          >
                            {item.title}
                          </span>
                          <span className="line-clamp-2 text-caption text-text-secondary">{item.message}</span>
                          <span className="text-caption text-text-tertiary">
                            {formatNotificationTime(item.createdAt)}
                          </span>
                        </span>
                        {!item.isRead ? (
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-600"
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-border-light p-2">
              <Button
                variant="ghost"
                size="sm"
                fullWidth
                onClick={() => {
                  setOpen(false);
                  router.push('/notifications');
                }}
              >
                Xem tất cả thông báo
              </Button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
