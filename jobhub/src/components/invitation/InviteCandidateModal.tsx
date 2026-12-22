'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, Send } from 'lucide-react';
import { Avatar, Button, Modal, Select, Spinner, Textarea, useToast, type SelectOption } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import type { CandidateListItemDto } from '@/types/candidate';
import type { EmployerInvitationDto } from '@/types/invitation';
import type { JobListResultDto } from '@/types/job';

const EXPIRES_OPTIONS: SelectOption[] = [
  { value: '7', label: '7 ngày' },
  { value: '14', label: '14 ngày (mặc định)' },
  { value: '30', label: '30 ngày' },
];

/**
 * Hộp thoại gửi lời mời ứng tuyển (T15.2 / UC17): chọn một tin đang hoạt động (BR10),
 * nhập lời nhắn và hạn phản hồi; gửi `POST /api/invitations`.
 */
export function InviteCandidateModal({
  candidate,
  open,
  onClose,
}: {
  candidate: CandidateListItemDto | null;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [jobs, setJobs] = useState<{ id: number; title: string }[]>([]);
  const [jobId, setJobId] = useState('');
  const [message, setMessage] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('14');
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jobError, setJobError] = useState<string | null>(null);
  const [prevOpen, setPrevOpen] = useState(open);

  // Đặt lại trạng thái ngay khi mở hộp thoại (điều chỉnh state trong lúc render —
  // khuyến nghị của React, tránh setState đồng bộ trong effect).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setIsLoadingJobs(true);
      setJobError(null);
      setMessage('');
      setExpiresInDays('14');
    }
  }

  useEffect(() => {
    if (!open) return;
    let active = true;
    apiRequest<JobListResultDto>('/api/jobs?scope=managed&status=PUBLISHED&pageSize=50')
      .then((data) => {
        if (!active) return;
        const items = data.items.map((job) => ({ id: job.id, title: job.title }));
        setJobs(items);
        setJobId(items[0] ? String(items[0].id) : '');
      })
      .catch(() => {
        if (active) setJobs([]);
      })
      .finally(() => {
        if (active) setIsLoadingJobs(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const jobOptions: SelectOption[] = jobs.map((job) => ({ value: String(job.id), label: job.title }));

  async function handleSubmit() {
    if (!candidate) return;
    setJobError(null);
    setIsSubmitting(true);
    try {
      await apiRequest<EmployerInvitationDto>('/api/invitations', {
        method: 'POST',
        body: {
          studentId: candidate.userId,
          jobId: Number(jobId),
          message: message.trim() ? message.trim() : null,
          expiresInDays: Number(expiresInDays),
        },
      });
      toast.success('Đã gửi lời mời ứng tuyển', `Lời mời đã được gửi tới ${candidate.fullName}.`);
      onClose();
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields?.jobId) setJobError(error.fields.jobId);
        toast.error('Gửi lời mời thất bại', error.message);
      } else {
        toast.error('Gửi lời mời thất bại', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mời ứng tuyển"
      description={candidate ? `Gửi lời mời tới ${candidate.fullName}` : undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button
            isLoading={isSubmitting}
            disabled={isLoadingJobs || jobOptions.length === 0}
            leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
            onClick={handleSubmit}
          >
            Gửi lời mời
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {candidate ? (
          <div className="flex items-center gap-3 rounded-md border border-border-light bg-surface-secondary p-3">
            <Avatar size="sm" name={candidate.fullName} src={candidate.avatarUrl} />
            <div className="flex flex-col">
              <span className="text-body font-semibold text-text-primary">{candidate.fullName}</span>
              {candidate.headline ? (
                <span className="text-caption text-text-tertiary">{candidate.headline}</span>
              ) : null}
            </div>
          </div>
        ) : null}

        {isLoadingJobs ? (
          <div className="flex items-center gap-2 text-body-sm text-text-tertiary">
            <Spinner size="sm" label={null} />
            Đang tải danh sách tin tuyển dụng…
          </div>
        ) : jobOptions.length === 0 ? (
          <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-bg p-3 text-body-sm text-warning">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Bạn chưa có tin tuyển dụng nào đang hiển thị. Vui lòng{' '}
              <Link href="/company/jobs" className="font-semibold underline">
                đăng tin
              </Link>{' '}
              trước khi mời ứng tuyển.
            </span>
          </div>
        ) : (
          <>
            <Select
              label="Tin tuyển dụng"
              required
              options={jobOptions}
              value={jobId}
              error={jobError ?? undefined}
              onChange={(event) => setJobId(event.target.value)}
              hint="Lời mời luôn gắn với một tin đang hiển thị còn hạn."
            />
            <Select
              label="Hạn phản hồi"
              options={EXPIRES_OPTIONS}
              value={expiresInDays}
              onChange={(event) => setExpiresInDays(event.target.value)}
            />
            <Textarea
              label="Lời nhắn (tùy chọn)"
              rows={4}
              placeholder="Ví dụ: Chúng tôi rất ấn tượng với hồ sơ của bạn và mong bạn ứng tuyển vào vị trí này…"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </>
        )}
      </div>
    </Modal>
  );
}
