'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Building2, CalendarClock, FileText, Inbox, RotateCcw } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  Skeleton,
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
import {
  APPLICATION_STATUS_LABELS,
  CLOSED_APPLICATION_STATUSES,
  type ApplicationDetailDto,
  type ApplicationStatusHistoryDto,
  type StudentApplicationDto,
  type StudentApplicationListDto,
} from '@/types/application';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types/enums';

const FILTERS: { value: ApplicationStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...APPLICATION_STATUSES.map((status) => ({ value: status, label: APPLICATION_STATUS_LABELS[status] })),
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

/** Đơn ứng tuyển có thể rút (chưa kết thúc và chưa bị rút). */
function canWithdraw(status: ApplicationStatus): boolean {
  return status !== 'WITHDRAWN' && !CLOSED_APPLICATION_STATUSES.includes(status);
}

/**
 * Danh sách đơn ứng tuyển của sinh viên (T14.2 / UC14):
 * lọc theo trạng thái, xem chi tiết kèm timeline xử lý và rút đơn theo quy tắc.
 */
export function StudentApplicationListSection({
  initial,
  status,
  highlightId = null,
}: {
  initial: StudentApplicationListDto;
  status: ApplicationStatus | 'ALL';
  highlightId?: number | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [withdrawTarget, setWithdrawTarget] = useState<StudentApplicationDto | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ApplicationDetailDto | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  function changeFilter(next: ApplicationStatus | 'ALL') {
    const params = new URLSearchParams();
    if (next !== 'ALL') params.set('status', next);
    const qs = params.toString();
    router.push(qs ? `/applications?${qs}` : '/applications');
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams();
    if (status !== 'ALL') params.set('status', status);
    if (nextPage > 1) params.set('page', String(nextPage));
    const qs = params.toString();
    router.push(qs ? `/applications?${qs}` : '/applications');
  }

  async function openDetail(applicationId: number) {
    setDetailId(applicationId);
    setDetail(null);
    setIsLoadingDetail(true);
    try {
      const data = await apiRequest<ApplicationDetailDto>(`/api/applications/${applicationId}`);
      setDetail(data);
    } catch (error) {
      toast.error(
        'Không tải được chi tiết đơn',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
      setDetailId(null);
    } finally {
      setIsLoadingDetail(false);
    }
  }

  async function handleWithdraw() {
    if (!withdrawTarget) return;
    setIsWithdrawing(true);
    try {
      await apiRequest(`/api/applications/${withdrawTarget.id}/withdraw`, { method: 'POST' });
      toast.success('Đã rút đơn ứng tuyển', `Đơn ứng tuyển vị trí “${withdrawTarget.job.title}” đã được rút.`);
      setWithdrawTarget(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Rút đơn thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsWithdrawing(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Đơn ứng tuyển của tôi</h2>
        <p className="text-body-sm text-text-secondary">
          Theo dõi trạng thái các đơn đã gửi, xem lịch sử xử lý và rút đơn khi cần.
        </p>
      </div>

      {/* Bộ lọc theo trạng thái */}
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
            icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có đơn ứng tuyển nào"
            description="Hãy tìm việc làm phù hợp và gửi đơn ứng tuyển đầu tiên của bạn."
            action={<Button onClick={() => router.push('/jobs')}>Tìm việc làm</Button>}
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vị trí ứng tuyển</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>CV đã dùng</TableHead>
                <TableHead>Ngày ứng tuyển</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((application) => (
                  <motion.tr
                    key={application.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className={cn(
                      'border-b border-border transition-colors duration-150 ease-out last:border-0 hover:bg-surface-hover',
                      application.id === highlightId && 'bg-primary-50',
                    )}
                  >
                    <TableCell className="min-w-[240px]">
                      <div className="flex flex-col gap-1">
                        <Link
                          href={`/jobs/${application.job.slug}`}
                          className="text-body font-semibold text-text-primary hover:text-primary-700"
                        >
                          {application.job.title}
                        </Link>
                        <span className="inline-flex items-center gap-1.5 text-caption text-text-tertiary">
                          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {application.job.companyName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={application.status} label={APPLICATION_STATUS_LABELS[application.status]} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-text-secondary">
                      {application.resumeTitle ?? '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-text-tertiary">
                      {formatJobDate(application.appliedAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openDetail(application.id)}>
                          Chi tiết
                        </Button>
                        {canWithdraw(application.status) ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                            onClick={() => setWithdrawTarget(application)}
                          >
                            Rút đơn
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
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} đơn ứng tuyển</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={changePage} />
          </div>
        </>
      )}

      {/* Xác nhận rút đơn */}
      <Modal
        open={withdrawTarget !== null}
        onClose={() => setWithdrawTarget(null)}
        title="Rút đơn ứng tuyển"
        description="Đơn sẽ chuyển sang trạng thái “Đã rút” và không thể ứng tuyển lại vào tin này."
        footer={
          <>
            <Button variant="outline" onClick={() => setWithdrawTarget(null)} disabled={isWithdrawing}>
              Hủy
            </Button>
            <Button variant="danger" isLoading={isWithdrawing} onClick={handleWithdraw}>
              Xác nhận rút đơn
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="text-body text-text-secondary">
            Bạn có chắc muốn rút đơn ứng tuyển vị trí{' '}
            <span className="font-semibold text-text-primary">{withdrawTarget?.job.title}</span>?
          </p>
        </div>
      </Modal>

      {/* Chi tiết kèm timeline */}
      <Modal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="Chi tiết đơn ứng tuyển"
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setDetailId(null)}>
            Đóng
          </Button>
        }
      >
        {isLoadingDetail || !detail ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="text-body font-semibold text-text-primary">{detail.jobTitle}</span>
              <span className="text-body-sm text-text-secondary">Ứng viên: {detail.studentName}</span>
              <div className="mt-1">
                <StatusBadge status={detail.status} label={APPLICATION_STATUS_LABELS[detail.status]} />
              </div>
            </div>

            {detail.resumeTitle ? (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-text-secondary">
                <FileText className="h-4 w-4 text-text-muted" aria-hidden="true" />
                CV: {detail.resumeTitle}
              </span>
            ) : null}

            {detail.coverLetter ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-body-sm font-medium text-text-secondary">Thư giới thiệu</span>
                <p className="whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                  {detail.coverLetter}
                </p>
              </div>
            ) : null}

            <div className="flex flex-col gap-3">
              <span className="text-body-sm font-medium text-text-secondary">Lịch sử xử lý</span>
              <ApplicationTimeline history={detail.history} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/** Timeline lịch sử chuyển trạng thái đơn ứng tuyển (BR12). */
export function ApplicationTimeline({ history }: { history: ApplicationStatusHistoryDto[] }) {
  if (history.length === 0) {
    return <p className="text-body-sm text-text-tertiary">Chưa có lịch sử xử lý.</p>;
  }

  return (
    <ol className="flex flex-col gap-4">
      {history.map((entry, index) => (
        <li key={entry.id} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span
              className={cn(
                'mt-0.5 inline-flex h-3 w-3 shrink-0 rounded-full border-2',
                index === 0 ? 'border-primary-600 bg-primary-600' : 'border-border-strong bg-surface',
              )}
              aria-hidden="true"
            />
            {index < history.length - 1 ? <span className="mt-1 w-px flex-1 bg-border" aria-hidden="true" /> : null}
          </div>
          <div className="flex flex-1 flex-col gap-1 pb-1">
            <span className="inline-flex flex-wrap items-center gap-2 text-body-sm">
              <StatusBadge status={entry.newStatus} label={APPLICATION_STATUS_LABELS[entry.newStatus]} />
              <span className="inline-flex items-center gap-1 text-caption text-text-tertiary">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDateTime(entry.createdAt)}
              </span>
            </span>
            <span className="text-caption text-text-tertiary">Người thực hiện: {entry.changedByName}</span>
            {entry.note ? <p className="text-body-sm text-text-secondary">{entry.note}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
