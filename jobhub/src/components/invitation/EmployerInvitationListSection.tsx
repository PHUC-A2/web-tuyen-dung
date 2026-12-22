'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Bell, Send, Undo2 } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { formatJobDate } from '@/components/job/jobLabels';
import { InvitationTimeline } from './StudentInvitationListSection';
import { INVITATION_STATUSES, type InvitationStatus } from '@/types/enums';
import {
  INVITATION_STATUS_LABELS,
  type EmployerInvitationDto,
  type InvitationListDto,
} from '@/types/invitation';

const FILTERS: { value: InvitationStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...INVITATION_STATUSES.map((status) => ({ value: status, label: INVITATION_STATUS_LABELS[status] })),
];

/**
 * Danh sách lời mời ứng tuyển nhà tuyển dụng đã gửi (T15.2 / UC17):
 * lọc theo trạng thái, xem chi tiết kèm dòng thời gian và thu hồi lời mời đang chờ.
 */
export function EmployerInvitationListSection({
  initial,
  status,
  highlightId = null,
}: {
  initial: InvitationListDto<EmployerInvitationDto>;
  status: InvitationStatus | 'ALL';
  highlightId?: number | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [cancelTarget, setCancelTarget] = useState<EmployerInvitationDto | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const detail = detailId !== null ? initial.items.find((item) => item.id === detailId) ?? null : null;

  function changeFilter(next: InvitationStatus | 'ALL') {
    const params = new URLSearchParams();
    if (next !== 'ALL') params.set('status', next);
    const qs = params.toString();
    router.push(qs ? `/company/invitations?${qs}` : '/company/invitations');
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams();
    if (status !== 'ALL') params.set('status', status);
    if (nextPage > 1) params.set('page', String(nextPage));
    const qs = params.toString();
    router.push(qs ? `/company/invitations?${qs}` : '/company/invitations');
  }

  async function handleCancel() {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await apiRequest(`/api/invitations/${cancelTarget.id}/cancel`, { method: 'POST' });
      toast.success('Đã thu hồi lời mời', `Lời mời tới ${cancelTarget.candidate.fullName} đã được thu hồi.`);
      setCancelTarget(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Thu hồi thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Lời mời đã gửi</h2>
        <p className="text-body-sm text-text-secondary">
          Theo dõi phản hồi của ứng viên và thu hồi những lời mời đang chờ phản hồi khi cần.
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
            description="Hãy tìm ứng viên phù hợp và gửi lời mời ứng tuyển đầu tiên của bạn."
            action={<Button onClick={() => router.push('/company/candidates')}>Tìm ứng viên</Button>}
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ứng viên</TableHead>
                <TableHead>Tin tuyển dụng</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Hạn phản hồi</TableHead>
                <TableHead>Ngày gửi</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((invitation) => (
                  <motion.tr
                    key={invitation.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className={cn(
                      'border-b border-border transition-colors duration-150 ease-out last:border-0 hover:bg-surface-hover',
                      invitation.id === highlightId && 'bg-primary-50',
                    )}
                  >
                    <TableCell className="min-w-[220px]">
                      <Link
                        href={`/company/candidates/${invitation.candidate.userId}`}
                        className="flex items-center gap-3"
                      >
                        <Avatar
                          size="sm"
                          name={invitation.candidate.fullName}
                          src={invitation.candidate.avatarUrl}
                        />
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate text-body font-semibold text-text-primary hover:text-primary-700">
                            {invitation.candidate.fullName}
                          </span>
                          {invitation.candidate.headline ? (
                            <span className="truncate text-caption text-text-tertiary">
                              {invitation.candidate.headline}
                            </span>
                          ) : null}
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="min-w-[200px]">
                      <Link
                        href={`/jobs/${invitation.job.slug}`}
                        className="text-body-sm font-medium text-text-primary hover:text-primary-700"
                      >
                        {invitation.job.title}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={invitation.status}
                        label={INVITATION_STATUS_LABELS[invitation.status]}
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-text-tertiary">
                      {invitation.expiresAt ? formatJobDate(invitation.expiresAt) : '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-text-tertiary">
                      {formatJobDate(invitation.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => setDetailId(invitation.id)}>
                          Chi tiết
                        </Button>
                        {invitation.status === 'PENDING' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Undo2 className="h-4 w-4" aria-hidden="true" />}
                            onClick={() => setCancelTarget(invitation)}
                          >
                            Thu hồi
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>

          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} lời mời</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={changePage} />
          </div>
        </>
      )}

      {/* Xác nhận thu hồi */}
      <Modal
        open={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        title="Thu hồi lời mời ứng tuyển"
        description="Lời mời sẽ chuyển sang trạng thái “Đã thu hồi” và ứng viên sẽ được thông báo."
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={isCancelling}>
              Hủy
            </Button>
            <Button variant="danger" isLoading={isCancelling} onClick={handleCancel}>
              Xác nhận thu hồi
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="text-body text-text-secondary">
            Bạn có chắc muốn thu hồi lời mời ứng tuyển vị trí{' '}
            <span className="font-semibold text-text-primary">{cancelTarget?.job.title}</span> đã gửi tới{' '}
            <span className="font-semibold text-text-primary">{cancelTarget?.candidate.fullName}</span>?
          </p>
        </div>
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
              <span className="text-body-sm text-text-secondary">Ứng viên: {detail.candidate.fullName}</span>
              <div className="mt-1">
                <StatusBadge status={detail.status} label={INVITATION_STATUS_LABELS[detail.status]} />
              </div>
            </div>

            {detail.message ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-body-sm font-medium text-text-secondary">Lời nhắn đã gửi</span>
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
