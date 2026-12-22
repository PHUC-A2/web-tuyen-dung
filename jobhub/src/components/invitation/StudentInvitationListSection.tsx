'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Building2, CalendarClock, Check, MapPin, Send, X } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { JOB_WORK_MODE_LABELS, formatJobDate } from '@/components/job/jobLabels';
import { INVITATION_STATUSES, type InvitationStatus } from '@/types/enums';
import {
  INVITATION_STATUS_LABELS,
  RESPONDABLE_INVITATION_STATUSES,
  type InvitationListDto,
  type StudentInvitationDto,
} from '@/types/invitation';

const FILTERS: { value: InvitationStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...INVITATION_STATUSES.map((status) => ({ value: status, label: INVITATION_STATUS_LABELS[status] })),
];

/** Định dạng ngày giờ ISO thành `dd/mm/yyyy hh:mm`. */
function formatDateTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Lời mời còn có thể phản hồi (đang chờ & chưa hết hạn). */
function canRespond(status: InvitationStatus): boolean {
  return RESPONDABLE_INVITATION_STATUSES.includes(status);
}

/** Một mốc trên dòng thời gian lời mời. */
interface InvitationTimelineEntry {
  key: string;
  label: string;
  at: string | null;
  tone: 'done' | 'muted';
}

/** Dựng các mốc trạng thái của lời mời từ dữ liệu hiện có (không cần bảng lịch sử riêng). */
export function buildInvitationTimeline(invitation: {
  status: InvitationStatus;
  createdAt: string;
  expiresAt: string | null;
  respondedAt: string | null;
}): InvitationTimelineEntry[] {
  const entries: InvitationTimelineEntry[] = [
    { key: 'created', label: 'Lời mời đã được gửi', at: invitation.createdAt, tone: 'done' },
  ];

  if (invitation.status === 'ACCEPTED') {
    entries.push({ key: 'accepted', label: 'Ứng viên đã chấp nhận lời mời', at: invitation.respondedAt, tone: 'done' });
  } else if (invitation.status === 'DECLINED') {
    entries.push({ key: 'declined', label: 'Ứng viên đã từ chối lời mời', at: invitation.respondedAt, tone: 'done' });
  } else if (invitation.status === 'CANCELLED') {
    entries.push({ key: 'cancelled', label: 'Nhà tuyển dụng đã thu hồi lời mời', at: null, tone: 'done' });
  } else if (invitation.status === 'EXPIRED') {
    entries.push({ key: 'expired', label: 'Lời mời đã hết hạn phản hồi', at: invitation.expiresAt, tone: 'done' });
  } else if (invitation.expiresAt) {
    entries.push({ key: 'deadline', label: 'Hạn phản hồi', at: invitation.expiresAt, tone: 'muted' });
  }

  return entries;
}

/** Dòng thời gian trạng thái lời mời ứng tuyển (dùng chung cho cả hai phía). */
export function InvitationTimeline(props: {
  status: InvitationStatus;
  createdAt: string;
  expiresAt: string | null;
  respondedAt: string | null;
}) {
  const entries = buildInvitationTimeline(props);

  return (
    <ol className="flex flex-col gap-3">
      {entries.map((entry, index) => (
        <li key={entry.key} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span
              className={cn(
                'mt-0.5 inline-flex h-3 w-3 shrink-0 rounded-full border-2',
                entry.tone === 'done' ? 'border-primary-600 bg-primary-600' : 'border-border-strong bg-surface',
              )}
              aria-hidden="true"
            />
            {index < entries.length - 1 ? <span className="mt-1 w-px flex-1 bg-border" aria-hidden="true" /> : null}
          </div>
          <div className="flex flex-1 flex-col gap-0.5 pb-1">
            <span className="text-body-sm text-text-primary">{entry.label}</span>
            <span className="inline-flex items-center gap-1 text-caption text-text-tertiary">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              {entry.at ? formatDateTime(entry.at) : '—'}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * Danh sách lời mời ứng tuyển sinh viên nhận được (T15.3 / UC18):
 * lọc theo trạng thái, xem chi tiết kèm dòng thời gian và chấp nhận/từ chối lời mời.
 */
export function StudentInvitationListSection({
  initial,
  status,
  highlightId = null,
}: {
  initial: InvitationListDto<StudentInvitationDto>;
  status: InvitationStatus | 'ALL';
  highlightId?: number | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<{ invitation: StudentInvitationDto; accept: boolean } | null>(null);
  const [isResponding, setIsResponding] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const detail = detailId !== null ? initial.items.find((item) => item.id === detailId) ?? null : null;

  function changeFilter(next: InvitationStatus | 'ALL') {
    const params = new URLSearchParams();
    if (next !== 'ALL') params.set('status', next);
    const qs = params.toString();
    router.push(qs ? `/invitations?${qs}` : '/invitations');
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams();
    if (status !== 'ALL') params.set('status', status);
    if (nextPage > 1) params.set('page', String(nextPage));
    const qs = params.toString();
    router.push(qs ? `/invitations?${qs}` : '/invitations');
  }

  async function handleRespond() {
    if (!target) return;
    setIsResponding(true);
    try {
      await apiRequest(`/api/invitations/${target.invitation.id}/respond`, {
        method: 'POST',
        body: { action: target.accept ? 'ACCEPT' : 'DECLINE' },
      });
      toast.success(
        target.accept ? 'Đã chấp nhận lời mời' : 'Đã từ chối lời mời',
        target.accept
          ? 'Nhà tuyển dụng đã được thông báo. Bạn vẫn cần ứng tuyển để được xét duyệt.'
          : 'Nhà tuyển dụng đã được thông báo về phản hồi của bạn.',
      );
      setTarget(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Phản hồi thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsResponding(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Lời mời ứng tuyển</h2>
        <p className="text-body-sm text-text-secondary">
          Nhà tuyển dụng đã mời bạn ứng tuyển vào các vị trí dưới đây. Chấp nhận lời mời chỉ ghi nhận phản hồi của
          bạn — bạn vẫn cần ứng tuyển để được xét duyệt.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={item.value === status}
            onClick={() => changeFilter(item.value)}
            className={cn(
              'inline-flex h-9 items-center rounded-full border px-3.5 text-body-sm font-medium transition-colors duration-150 ease-out',
              item.value === status
                ? 'border-primary-600 bg-primary-600 text-text-inverse'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Bell className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có lời mời nào"
            description="Khi nhà tuyển dụng mời bạn ứng tuyển, lời mời sẽ xuất hiện tại đây."
            action={<Button onClick={() => router.push('/jobs')}>Tìm việc làm</Button>}
          />
        </Card>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            <AnimatePresence initial={false}>
              {initial.items.map((invitation) => (
                <motion.li
                  key={invitation.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                >
                  <Card
                    padding="lg"
                    className={cn('flex flex-col gap-4', invitation.id === highlightId && 'border-primary-200 bg-primary-50')}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-700">
                          <Building2 className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="flex flex-col gap-1">
                          <Link
                            href={`/jobs/${invitation.job.slug}`}
                            className="text-body font-semibold text-text-primary hover:text-primary-700"
                          >
                            {invitation.job.title}
                          </Link>
                          <span className="text-body-sm text-text-secondary">{invitation.companyName}</span>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {invitation.job.province ? (
                              <span className="inline-flex items-center gap-1 text-caption text-text-tertiary">
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                {invitation.job.province}
                              </span>
                            ) : null}
                            <Badge variant="neutral">{JOB_WORK_MODE_LABELS[invitation.job.workMode]}</Badge>
                          </div>
                        </div>
                      </div>
                      <StatusBadge
                        status={invitation.status}
                        label={INVITATION_STATUS_LABELS[invitation.status]}
                      />
                    </div>

                    {invitation.message ? (
                      <p className="whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                        {invitation.message}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-caption text-text-tertiary">
                      <span>Gửi ngày: {formatJobDate(invitation.createdAt)}</span>
                      {invitation.expiresAt ? <span>Hạn phản hồi: {formatJobDate(invitation.expiresAt)}</span> : null}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-border-light pt-3">
                      <Button variant="ghost" size="sm" onClick={() => setDetailId(invitation.id)}>
                        Xem chi tiết
                      </Button>
                      {canRespond(invitation.status) ? (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
                            onClick={() => setTarget({ invitation, accept: false })}
                          >
                            Từ chối
                          </Button>
                          <Button
                            size="sm"
                            leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
                            onClick={() => setTarget({ invitation, accept: true })}
                          >
                            Chấp nhận
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </Card>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} lời mời</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={changePage} />
          </div>
        </>
      )}

      {/* Xác nhận phản hồi lời mời */}
      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target?.accept ? 'Chấp nhận lời mời' : 'Từ chối lời mời'}
        description={
          target?.accept
            ? 'Chấp nhận lời mời chỉ ghi nhận phản hồi của bạn, không đồng nghĩa với việc bạn được tuyển.'
            : 'Nhà tuyển dụng sẽ nhận được thông báo về phản hồi từ chối của bạn.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={isResponding}>
              Hủy
            </Button>
            <Button
              variant={target?.accept ? 'primary' : 'danger'}
              isLoading={isResponding}
              onClick={handleRespond}
            >
              {target?.accept ? 'Xác nhận chấp nhận' : 'Xác nhận từ chối'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          Lời mời ứng tuyển vị trí{' '}
          <span className="font-semibold text-text-primary">{target?.invitation.job.title}</span> từ{' '}
          <span className="font-semibold text-text-primary">{target?.invitation.companyName}</span>?
        </p>
      </Modal>

      {/* Chi tiết lời mời */}
      <Modal
        open={detail !== null}
        onClose={() => setDetailId(null)}
        title="Chi tiết lời mời ứng tuyển"
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setDetailId(null)}>
            Đóng
          </Button>
        }
      >
        {detail ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-body font-semibold text-text-primary">
                <Send className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {detail.job.title}
              </span>
              <span className="text-body-sm text-text-secondary">{detail.companyName}</span>
              <div className="mt-1">
                <StatusBadge status={detail.status} label={INVITATION_STATUS_LABELS[detail.status]} />
              </div>
            </div>

            {detail.message ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-body-sm font-medium text-text-secondary">Lời nhắn từ nhà tuyển dụng</span>
                <p className="whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                  {detail.message}
                </p>
              </div>
            ) : null}

            <div className="flex flex-col gap-3">
              <span className="text-body-sm font-medium text-text-secondary">Trạng thái lời mời</span>
              <InvitationTimeline
                status={detail.status}
                createdAt={detail.createdAt}
                expiresAt={detail.expiresAt}
                respondedAt={detail.respondedAt}
              />
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
