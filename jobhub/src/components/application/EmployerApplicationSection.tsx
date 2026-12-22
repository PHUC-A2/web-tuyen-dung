'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, Inbox, Sparkles, Users } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
  type SelectOption,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { formatJobDate } from '@/components/job/jobLabels';
import { PROFICIENCY_LABELS } from '@/components/candidate/candidateLabels';
import { ApplicationTimeline } from './StudentApplicationListSection';
import {
  APPLICATION_STATUS_LABELS,
  CLOSED_APPLICATION_STATUSES,
  EMPLOYER_APPLICATION_STATUSES,
  type ApplicationDetailDto,
  type EmployerApplicationDto,
  type EmployerApplicationListDto,
} from '@/types/application';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types/enums';

const FILTERS: { value: ApplicationStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...APPLICATION_STATUSES.map((status) => ({ value: status, label: APPLICATION_STATUS_LABELS[status] })),
];

const STATUS_OPTIONS: SelectOption[] = EMPLOYER_APPLICATION_STATUSES.map((status) => ({
  value: status,
  label: APPLICATION_STATUS_LABELS[status],
}));

/**
 * Danh sách ứng viên & quản lý trạng thái đơn ứng tuyển phía nhà tuyển dụng (T14.3 / UC15).
 * Dùng chung cho trang tổng hợp `/company/applications` và trang theo tin
 * `/company/jobs/[id]/applicants`.
 */
export function EmployerApplicationSection({
  initial,
  status,
  basePath,
  highlightId = null,
  heading = 'Ứng viên ứng tuyển',
}: {
  /** `null` khi nhà tuyển dụng chưa có hồ sơ doanh nghiệp. */
  initial: EmployerApplicationListDto | null;
  status: ApplicationStatus | 'ALL';
  /** Đường dẫn gốc dùng cho lọc & phân trang (giữ nguyên các tham số khác). */
  basePath: string;
  highlightId?: number | null;
  heading?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<EmployerApplicationDto | null>(null);
  const [nextStatus, setNextStatus] = useState<string>(EMPLOYER_APPLICATION_STATUSES[0]);
  const [note, setNote] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ApplicationDetailDto | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  function buildPath(params: URLSearchParams): string {
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  function changeFilter(next: ApplicationStatus | 'ALL') {
    const params = new URLSearchParams();
    if (next !== 'ALL') params.set('status', next);
    router.push(buildPath(params));
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams();
    if (status !== 'ALL') params.set('status', status);
    if (nextPage > 1) params.set('page', String(nextPage));
    router.push(buildPath(params));
  }

  function openStatusModal(application: EmployerApplicationDto) {
    setTarget(application);
    const allowed = EMPLOYER_APPLICATION_STATUSES.filter((item) => item !== application.status);
    setNextStatus(allowed[0] ?? EMPLOYER_APPLICATION_STATUSES[0]);
    setNote('');
    setStatusError(null);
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

  async function handleUpdateStatus() {
    if (!target) return;
    setIsSaving(true);
    setStatusError(null);
    try {
      await apiRequest(`/api/applications/${target.id}/status`, {
        method: 'PUT',
        body: { status: nextStatus, note: note.trim() ? note.trim() : null },
      });
      toast.success('Đã cập nhật trạng thái', `Ứng viên đã được chuyển sang “${APPLICATION_STATUS_LABELS[nextStatus as ApplicationStatus]}”.`);
      setTarget(null);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields?.status) setStatusError(error.fields.status);
        toast.error('Cập nhật thất bại', error.message);
      } else {
        toast.error('Cập nhật thất bại', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  if (!initial) {
    return (
      <Card padding="none">
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title="Chưa có hồ sơ doanh nghiệp"
          description="Bạn cần tạo hồ sơ doanh nghiệp trước khi quản lý ứng viên ứng tuyển."
          action={<Button onClick={() => router.push('/company')}>Tạo hồ sơ doanh nghiệp</Button>}
        />
      </Card>
    );
  }

  if (initial.items.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3 font-semibold text-text-primary">{heading}</h2>
          <p className="text-body-sm text-text-secondary">
            Quản lý ứng viên, xem hồ sơ/CV và cập nhật trạng thái xử lý đơn ứng tuyển.
          </p>
        </div>
        <Card padding="none">
          <EmptyState
            icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có ứng viên nào"
            description="Khi có sinh viên ứng tuyển vào tin tuyển dụng của bạn, họ sẽ xuất hiện tại đây."
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">{heading}</h2>
        <p className="text-body-sm text-text-secondary">
          Quản lý ứng viên, xem hồ sơ/CV và cập nhật trạng thái xử lý đơn ứng tuyển.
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

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ứng viên</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead>CV</TableHead>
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
                  <Link href={`/company/candidates/${application.candidate.userId}`} className="flex items-center gap-3">
                    <Avatar size="sm" name={application.candidate.fullName} src={application.candidate.avatarUrl} />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-body font-semibold text-text-primary hover:text-primary-700">
                        {application.candidate.fullName}
                      </span>
                      {application.candidate.headline ? (
                        <span className="truncate text-caption text-text-tertiary">{application.candidate.headline}</span>
                      ) : null}
                    </div>
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge status={application.status} label={APPLICATION_STATUS_LABELS[application.status]} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-body-sm text-text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-text-muted" aria-hidden="true" />
                    {application.resumeTitle ?? '—'}
                  </span>
                </TableCell>
                <TableCell className="whitespace-nowrap text-body-sm text-text-tertiary">
                  {formatJobDate(application.appliedAt)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openDetail(application.id)}>
                      Chi tiết
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={CLOSED_APPLICATION_STATUSES.includes(application.status)}
                      onClick={() => openStatusModal(application)}
                    >
                      Cập nhật trạng thái
                    </Button>
                  </div>
                </TableCell>
              </motion.tr>
            ))}
          </AnimatePresence>
        </TableBody>
      </Table>

      <div className="flex items-center justify-between gap-3">
        <p className="text-body-sm text-text-tertiary">Tổng {initial.total} ứng viên</p>
        <Pagination page={initial.page} totalPages={initial.totalPages} onChange={changePage} />
      </div>

      {/* Cập nhật trạng thái */}
      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title="Cập nhật trạng thái đơn ứng tuyển"
        description="Mọi thay đổi trạng thái đều được ghi nhận vào lịch sử xử lý và thông báo cho ứng viên."
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={isSaving}>
              Hủy
            </Button>
            <Button isLoading={isSaving} onClick={handleUpdateStatus}>
              Lưu trạng thái
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-md border border-border-light bg-surface-secondary p-3">
            <Avatar size="sm" name={target?.candidate.fullName ?? ''} src={target?.candidate.avatarUrl ?? null} />
            <div className="flex flex-col">
              <span className="text-body font-semibold text-text-primary">{target?.candidate.fullName}</span>
              <span className="text-caption text-text-tertiary">
                Trạng thái hiện tại: {target ? APPLICATION_STATUS_LABELS[target.status] : ''}
              </span>
            </div>
          </div>

          {target?.candidate.skills.length ? (
            <div className="flex flex-wrap gap-1.5">
              {target.candidate.skills.slice(0, 6).map((skill) => (
                <Badge key={skill.skillId} variant="neutral">
                  {skill.skillName} · {PROFICIENCY_LABELS[skill.proficiency]}
                </Badge>
              ))}
            </div>
          ) : null}

          <Select
            label="Trạng thái mới"
            required
            options={STATUS_OPTIONS}
            value={nextStatus}
            error={statusError ?? undefined}
            onChange={(event) => setNextStatus(event.target.value)}
          />
          <Textarea
            label="Ghi chú (tùy chọn)"
            rows={3}
            placeholder="Ví dụ: Hẹn phỏng vấn vòng 1 vào tuần sau…"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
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
              <span className="inline-flex items-center gap-1.5 text-body-sm text-text-secondary">
                <Users className="h-4 w-4 text-text-muted" aria-hidden="true" />
                Ứng viên: {detail.studentName}
              </span>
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
              <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-text-secondary">
                <Sparkles className="h-4 w-4 text-primary-600" aria-hidden="true" />
                Lịch sử xử lý
              </span>
              <ApplicationTimeline history={detail.history} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
