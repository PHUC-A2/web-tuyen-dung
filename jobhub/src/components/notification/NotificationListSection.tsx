'use client';

import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { Button, Card, EmptyState, Pagination, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { NotificationListDto } from '@/types/notification';
import { formatNotificationTime, notificationIcon } from './notificationMeta';

export type NotificationReadFilter = 'ALL' | 'UNREAD' | 'READ';

const FILTERS: { value: NotificationReadFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'UNREAD', label: 'Chưa đọc' },
  { value: 'READ', label: 'Đã đọc' },
];

function filterParams(filter: NotificationReadFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter === 'UNREAD') params.set('isRead', 'false');
  else if (filter === 'READ') params.set('isRead', 'true');
  return params;
}

/**
 * Danh sách thông báo đầy đủ (T16.2 / UC19): lọc theo trạng thái đã đọc, điều hướng tới
 * liên kết, đánh dấu đã đọc / tất cả đã đọc và phân trang.
 */
export function NotificationListSection({
  initial,
  filter,
}: {
  initial: NotificationListDto;
  filter: NotificationReadFilter;
}) {
  const router = useRouter();
  const toast = useToast();

  function navigate(nextFilter: NotificationReadFilter, page = 1) {
    const params = filterParams(nextFilter);
    if (page > 1) params.set('page', String(page));
    const qs = params.toString();
    router.push(qs ? `/notifications?${qs}` : '/notifications');
  }

  async function handleSelect(id: number, linkUrl: string | null) {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PUT' });
    } catch {
      // Bỏ qua lỗi đánh dấu đã đọc; vẫn tiếp tục điều hướng theo liên kết.
    }
    if (linkUrl) router.push(linkUrl);
    else router.refresh();
  }

  async function handleMarkAll() {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PUT' });
      toast.success('Đã đánh dấu tất cả là đã đọc');
      router.refresh();
    } catch (error) {
      toast.error(
        'Thao tác thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={item.value === filter}
              onClick={() => navigate(item.value)}
              className={cn(
                'inline-flex h-9 items-center rounded-full border px-3.5 text-body-sm font-medium transition-colors duration-150 ease-out',
                item.value === filter
                  ? 'border-primary-600 bg-primary-600 text-text-inverse'
                  : 'border-border bg-surface text-text-secondary hover:bg-surface-hover',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {initial.unreadCount > 0 ? (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
            onClick={handleMarkAll}
          >
            Đánh dấu tất cả đã đọc
          </Button>
        ) : null}
      </div>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Bell className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có thông báo"
            description="Khi có cập nhật về ứng tuyển, lời mời hoặc xác minh doanh nghiệp, thông báo sẽ xuất hiện tại đây."
          />
        </Card>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {initial.items.map((item) => {
                const Icon = notificationIcon(item.type);
                return (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                  >
                    <Card
                      padding="lg"
                      className={cn('transition-colors duration-150 ease-out', !item.isRead && 'border-primary-200 bg-primary-50/60')}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id, item.linkUrl)}
                        className="flex w-full items-start gap-3 text-left"
                      >
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-text-secondary">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="flex items-center gap-2">
                            <span
                              className={cn(
                                'text-body',
                                item.isRead ? 'font-medium text-text-secondary' : 'font-semibold text-text-primary',
                              )}
                            >
                              {item.title}
                            </span>
                            {!item.isRead ? (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-primary-600" aria-hidden="true" />
                            ) : null}
                          </span>
                          <span className="text-body-sm text-text-secondary">{item.message}</span>
                          <span className="text-caption text-text-tertiary">
                            {formatNotificationTime(item.createdAt)}
                          </span>
                        </span>
                      </button>
                    </Card>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} thông báo</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={(page) => navigate(filter, page)} />
          </div>
        </>
      )}
    </div>
  );
}
