'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Briefcase, Eye, Inbox, Pencil, Plus, Send, Trash2, XCircle } from 'lucide-react';
import {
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
import { JOB_EMPLOYMENT_TYPE_LABELS, JOB_STATUS_LABELS, formatJobDate, formatJobSalary } from './jobLabels';
import type { JobListItemDto, JobListResultDto } from '@/types/job';
import type { JobStatus } from '@/types/enums';

const FILTERS: { value: JobStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { value: 'PUBLISHED', label: 'Đã đăng' },
  { value: 'REJECTED', label: 'Bị từ chối' },
  { value: 'CLOSED', label: 'Đã đóng' },
  { value: 'EXPIRED', label: 'Hết hạn' },
];

interface ConfirmState {
  job: JobListItemDto;
  action: 'delete' | 'close';
}

/** Danh sách quản lý tin tuyển dụng của nhà tuyển dụng (T08.3 / UC08). */
export function EmployerJobListSection({
  initial,
  status,
}: {
  /** `null` khi nhà tuyển dụng chưa có hồ sơ doanh nghiệp. */
  initial: JobListResultDto | null;
  status: JobStatus | 'ALL';
}) {
  const router = useRouter();
  const toast = useToast();
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  function changeFilter(next: JobStatus | 'ALL') {
    const params = new URLSearchParams();
    if (next !== 'ALL') params.set('status', next);
    const qs = params.toString();
    router.push(qs ? `/company/jobs?${qs}` : '/company/jobs');
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams();
    if (status !== 'ALL') params.set('status', status);
    if (nextPage > 1) params.set('page', String(nextPage));
    const qs = params.toString();
    router.push(qs ? `/company/jobs?${qs}` : '/company/jobs');
  }

  async function runAction(job: JobListItemDto, action: 'submit' | 'close' | 'delete') {
    setPendingId(job.id);
    try {
      if (action === 'delete') {
        const result = await apiRequest<{ softDeleted: boolean }>(`/api/jobs/${job.id}`, { method: 'DELETE' });
        toast.success(
          'Đã xóa tin tuyển dụng',
          result.softDeleted
            ? 'Tin đã phát sinh ứng tuyển/lời mời nên được chuyển sang trạng thái "Đã đóng".'
            : `${job.title} đã được xóa khỏi danh sách.`,
        );
      } else if (action === 'submit') {
        await apiRequest(`/api/jobs/${job.id}/submit`, { method: 'POST' });
        toast.success('Đã gửi duyệt', `${job.title} đang chờ quản trị viên kiểm duyệt.`);
      } else {
        await apiRequest(`/api/jobs/${job.id}/close`, { method: 'POST' });
        toast.success('Đã đóng tin', `${job.title} sẽ không còn nhận ứng tuyển.`);
      }
      router.refresh();
    } catch (error) {
      toast.error(
        'Thao tác thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setPendingId(null);
    }
  }

  async function handleConfirm() {
    if (!confirm) return;
    setIsConfirming(true);
    await runAction(confirm.job, confirm.action);
    setIsConfirming(false);
    setConfirm(null);
  }

  if (!initial) {
    return (
      <Card padding="none">
        <EmptyState
          icon={<Briefcase className="h-6 w-6" aria-hidden="true" />}
          title="Chưa có hồ sơ doanh nghiệp"
          description="Bạn cần tạo hồ sơ doanh nghiệp trước khi đăng tin tuyển dụng."
          action={<Button onClick={() => router.push('/company')}>Tạo hồ sơ doanh nghiệp</Button>}
        />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3 font-semibold text-text-primary">Tin tuyển dụng của bạn</h2>
          <p className="text-body-sm text-text-secondary">
            Tạo, chỉnh sửa và theo dõi trạng thái các tin tuyển dụng của doanh nghiệp.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={() => router.push('/company/jobs/create')}>
          Tạo tin tuyển dụng
        </Button>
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
            title="Chưa có tin tuyển dụng nào"
            description="Bắt đầu bằng cách tạo tin tuyển dụng đầu tiên và gửi duyệt để hiển thị với ứng viên."
            action={<Button onClick={() => router.push('/company/jobs/create')}>Tạo tin tuyển dụng</Button>}
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vị trí tuyển dụng</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Mức lương</TableHead>
                <TableHead>Hạn ứng tuyển</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((job) => (
                  <motion.tr
                    key={job.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className="border-b border-border transition-colors duration-150 ease-out last:border-0 hover:bg-surface-hover"
                  >
                    <TableCell className="min-w-[240px]">
                      <div className="flex flex-col gap-1">
                        <Link
                          href={`/company/jobs/${job.id}/edit`}
                          className="text-body font-semibold text-text-primary hover:text-primary-700"
                        >
                          {job.title}
                        </Link>
                        <span className="text-caption text-text-tertiary">
                          {JOB_EMPLOYMENT_TYPE_LABELS[job.employmentType]}
                          {job.location ? ` • ${job.location}` : job.province ? ` • ${job.province}` : ''}
                        </span>
                        {job.status === 'REJECTED' ? (
                          <span className="text-caption text-error">
                            Đã bị từ chối — vui lòng chỉnh sửa và gửi duyệt lại.
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={job.status} label={JOB_STATUS_LABELS[job.status]} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-text-secondary">
                      {formatJobSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.isSalaryNegotiable)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-text-secondary">
                      {formatJobDate(job.deadline)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-text-tertiary">
                      {formatJobDate(job.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1.5">
                        {job.status === 'PUBLISHED' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            iconOnly
                            aria-label={`Xem tin ${job.title}`}
                            onClick={() => window.open(`/jobs/${job.slug}`, '_blank', 'noopener')}
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        ) : null}

                        {job.status === 'DRAFT' || job.status === 'REJECTED' ? (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              iconOnly
                              aria-label={`Chỉnh sửa ${job.title}`}
                              onClick={() => router.push(`/company/jobs/${job.id}/edit`)}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              isLoading={pendingId === job.id}
                              leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                              onClick={() => runAction(job, 'submit')}
                            >
                              Gửi duyệt
                            </Button>
                          </>
                        ) : null}

                        {job.status === 'PUBLISHED' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={pendingId === job.id}
                            leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
                            onClick={() => setConfirm({ job, action: 'close' })}
                          >
                            Đóng tin
                          </Button>
                        ) : null}

                        {job.status !== 'PENDING_APPROVAL' && job.status !== 'PUBLISHED' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            iconOnly
                            aria-label={`Xóa tin ${job.title}`}
                            onClick={() => setConfirm({ job, action: 'delete' })}
                          >
                            <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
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
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} tin tuyển dụng</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={changePage} />
          </div>
        </>
      )}

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.action === 'delete' ? 'Xóa tin tuyển dụng' : 'Đóng tin tuyển dụng'}
        description={
          confirm?.action === 'delete'
            ? 'Tin sẽ bị xóa. Nếu tin đã phát sinh ứng tuyển hoặc lời mời, hệ thống sẽ chuyển sang trạng thái "Đã đóng" để bảo toàn dữ liệu.'
            : 'Tin sẽ chuyển sang trạng thái "Đã đóng" và không còn nhận ứng tuyển.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(null)} disabled={isConfirming}>
              Hủy
            </Button>
            <Button
              variant={confirm?.action === 'delete' ? 'danger' : 'primary'}
              isLoading={isConfirming}
              onClick={handleConfirm}
            >
              {confirm?.action === 'delete' ? 'Xóa tin' : 'Đóng tin'}
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="text-body text-text-secondary">
            Bạn có chắc muốn {confirm?.action === 'delete' ? 'xóa' : 'đóng'} tin{' '}
            <span className="font-semibold text-text-primary">{confirm?.job.title}</span>?
          </p>
        </div>
      </Modal>
    </div>
  );
}
