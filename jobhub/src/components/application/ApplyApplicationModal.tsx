'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, FileText, Send } from 'lucide-react';
import { Button, Modal, Select, Spinner, Textarea, useToast, type SelectOption } from '@/components/ui';
import { useAuth } from '@/components/shared';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import type { ResumeDto } from '@/types/resume';
import type { StudentApplicationDto } from '@/types/application';
import type { JobDto } from '@/types/job';

/**
 * Hộp thoại ứng tuyển (T14.1 / UC14): hiển thị thông tin hồ sơ sinh viên, cho chọn CV đang
 * hoạt động và nhập lời nhắn; gửi `POST /api/applications` (BR04/BR05).
 */
export function ApplyApplicationModal({
  job,
  open,
  onClose,
}: {
  job: JobDto;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [resumes, setResumes] = useState<ResumeDto[]>([]);
  const [resumeId, setResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [isLoadingResumes, setIsLoadingResumes] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [prevOpen, setPrevOpen] = useState(open);

  // Đặt lại trạng thái ngay khi mở hộp thoại (điều chỉnh state trong lúc render —
  // khuyến nghị của React, tránh setState đồng bộ trong effect).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open && user?.role === 'STUDENT') {
      setIsLoadingResumes(true);
      setResumeError(null);
    }
  }

  useEffect(() => {
    if (!open || user?.role !== 'STUDENT') return;
    let active = true;
    apiRequest<ResumeDto[]>('/api/resumes')
      .then((items) => {
        if (!active) return;
        const activeResumes = items.filter((item) => item.status === 'ACTIVE');
        setResumes(activeResumes);
        const preferred = activeResumes.find((item) => item.isDefault) ?? activeResumes[0];
        setResumeId(preferred ? String(preferred.id) : '');
      })
      .catch(() => {
        if (active) setResumes([]);
      })
      .finally(() => {
        if (active) setIsLoadingResumes(false);
      });
    return () => {
      active = false;
    };
  }, [open, user?.role]);

  const resumeOptions: SelectOption[] = resumes.map((resume) => ({
    value: String(resume.id),
    label: resume.isDefault ? `${resume.title} (CV chính)` : resume.title,
  }));

  async function handleSubmit() {
    setResumeError(null);
    setIsSubmitting(true);
    try {
      const created = await apiRequest<StudentApplicationDto>('/api/applications', {
        method: 'POST',
        body: {
          jobId: job.id,
          resumeId: resumeId ? Number(resumeId) : null,
          coverLetter: coverLetter.trim() ? coverLetter.trim() : null,
        },
      });
      toast.success('Ứng tuyển thành công', `Đơn ứng tuyển vị trí “${job.title}” đã được gửi đến nhà tuyển dụng.`);
      onClose();
      router.push(`/applications?highlight=${created.id}`);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields?.resumeId) setResumeError(error.fields.resumeId);
        toast.error('Ứng tuyển thất bại', error.message);
      } else {
        toast.error('Ứng tuyển thất bại', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ứng tuyển vị trí"
      description={job.title}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button
            isLoading={isSubmitting}
            leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
            onClick={handleSubmit}
          >
            Gửi đơn ứng tuyển
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm">
          <p className="text-text-secondary">
            Ứng tuyển với tên <span className="font-semibold text-text-primary">{user?.fullName}</span>.
          </p>
          <p className="mt-1 text-caption text-text-tertiary">
            Nhà tuyển dụng sẽ xem hồ sơ và CV bạn chọn kèm theo đơn ứng tuyển này.
          </p>
        </div>

        {isLoadingResumes ? (
          <div className="flex items-center gap-2 text-body-sm text-text-tertiary">
            <Spinner size="sm" label={null} />
            Đang tải danh sách CV…
          </div>
        ) : resumeOptions.length === 0 ? (
          <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-bg p-3 text-body-sm text-warning">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Bạn chưa có CV đang hoạt động. Vui lòng{' '}
              <Link href="/cv" className="font-semibold underline">
                tạo CV
              </Link>{' '}
              trước khi ứng tuyển.
            </span>
          </div>
        ) : (
          <>
            <Select
              label="Chọn CV"
              required
              options={resumeOptions}
              value={resumeId}
              error={resumeError ?? undefined}
              onChange={(event) => setResumeId(event.target.value)}
              hint="Mặc định dùng CV chính của bạn."
            />
            <Textarea
              label="Lời nhắn / thư giới thiệu (tùy chọn)"
              rows={5}
              placeholder="Giới thiệu ngắn gọn về bản thân và lý do bạn phù hợp với vị trí này…"
              value={coverLetter}
              onChange={(event) => setCoverLetter(event.target.value)}
            />
            <p className="inline-flex items-center gap-1.5 text-caption text-text-tertiary">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Mỗi tin tuyển dụng bạn chỉ có thể ứng tuyển một lần.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}
