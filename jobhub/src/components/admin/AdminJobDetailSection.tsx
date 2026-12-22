'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Breadcrumb,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CompanyLogo,
  Modal,
  StatusBadge,
  Textarea,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import type { AdminJobDecision, AdminJobDetailDto } from '@/types/adminJob';
import {
  JOB_EMPLOYMENT_TYPE_LABELS,
  JOB_LEVEL_LABELS,
  JOB_MAJOR_RELEVANCE_LABELS,
  JOB_SKILL_REQUIREMENT_LABELS,
  JOB_STATUS_LABELS,
  JOB_WORK_MODE_LABELS,
  formatJobDate,
  formatJobSalary,
} from '@/components/job/jobLabels';
import { VERIFICATION_STATUS_LABELS, formatAdminDateTime } from './adminLabels';

/** Một dòng thông tin nhãn – giá trị trong chi tiết tin tuyển dụng. */
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex text-text-muted">{icon}</span>
      <div className="flex min-w-0 flex-col">
        <span className="text-body-sm text-text-tertiary">{label}</span>
        <span className="break-words text-body text-text-primary">{value && value.trim() ? value : '—'}</span>
      </div>
    </div>
  );
}

/** Chi tiết & kiểm duyệt tin tuyển dụng (T18.1 / UC22). */
export function AdminJobDetailSection({ job }: { job: AdminJobDetailDto }) {
  const router = useRouter();
  const toast = useToast();
  const [decision, setDecision] = useState<AdminJobDecision | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPending = job.status === 'PENDING_APPROVAL';
  const isPublished = job.status === 'PUBLISHED';
  const isRejected = job.status === 'REJECTED';

  function closeModal() {
    setDecision(null);
    setReason('');
    setReasonError(undefined);
  }

  async function handleConfirm() {
    if (!decision) return;
    if (decision === 'REJECTED' && !reason.trim()) {
      setReasonError('Vui lòng nhập lý do từ chối tin tuyển dụng.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest(`/api/admin/jobs/${job.id}/moderate`, {
        method: 'POST',
        body: { decision, rejectionReason: decision === 'REJECTED' ? reason : null },
      });
      toast.success(
        decision === 'PUBLISHED' ? 'Đã duyệt đăng tin tuyển dụng' : 'Đã từ chối tin tuyển dụng',
        'Nhà tuyển dụng đã được thông báo về kết quả kiểm duyệt.',
      );
      closeModal();
      router.refresh();
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
      if (error instanceof ApiRequestError && error.fields?.rejectionReason) {
        setReasonError(error.fields.rejectionReason);
      }
      if (error instanceof ApiRequestError && error.status === 409) {
        closeModal();
        router.refresh();
      }
      toast.error('Thao tác thất bại', message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.page, ease: EASE_OUT }}
      className="flex flex-col gap-6"
    >
      <Breadcrumb
        items={[
          { label: 'Tin tuyển dụng', href: '/admin/jobs' },
          { label: job.title },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
            <Briefcase className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-h3 font-semibold text-text-primary">{job.title}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={job.status} label={JOB_STATUS_LABELS[job.status]} />
              <span className="text-body-sm text-text-tertiary">Doanh nghiệp: {job.companyName || '—'}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/admin/jobs')}
          >
            Danh sách
          </Button>
          {isPending ? (
            <>
              <Button
                variant="danger"
                leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setDecision('REJECTED')}
              >
                Từ chối
              </Button>
              <Button
                leftIcon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setDecision('PUBLISHED')}
              >
                Duyệt đăng
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {isPublished || isRejected ? (
        <Card padding="md" className="border-l-4 border-l-primary-600">
          <div className="flex items-start gap-3">
            {isPublished ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
            )}
            <div className="flex flex-col gap-1">
              <span className="text-body font-semibold text-text-primary">
                {isPublished ? 'Tin đã được duyệt đăng' : 'Tin đã bị từ chối'}
              </span>
              <span className="text-body-sm text-text-secondary">
                Thời điểm kiểm duyệt: {formatAdminDateTime(job.reviewedAt)}
              </span>
              {isRejected && job.rejectionReason ? (
                <span className="mt-1 rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                  Lý do từ chối: {job.rejectionReason}
                </span>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader className="mb-4">
            <CardTitle>Nội dung tin tuyển dụng</CardTitle>
            <CardDescription>Thông tin nhà tuyển dụng cung cấp để ứng viên xem xét.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-text-tertiary">Mô tả công việc</span>
              <p className="whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                {job.description && job.description.trim() ? job.description : '—'}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-text-tertiary">Yêu cầu ứng viên</span>
              <p className="whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                {job.requirements && job.requirements.trim() ? job.requirements : '—'}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-text-tertiary">Quyền lợi</span>
              <p className="whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                {job.benefits && job.benefits.trim() ? job.benefits : '—'}
              </p>
            </div>

            {job.skills.length > 0 ? (
              <div className="flex flex-col gap-2">
                <span className="text-body-sm text-text-tertiary">Kỹ năng yêu cầu</span>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <Badge key={skill.skillId} variant="neutral">
                      {skill.skillName} · {JOB_SKILL_REQUIREMENT_LABELS[skill.requirementType]}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {job.majors.length > 0 ? (
              <div className="flex flex-col gap-2">
                <span className="text-body-sm text-text-tertiary">Ngành học liên quan</span>
                <div className="flex flex-wrap gap-2">
                  {job.majors.map((major) => (
                    <Badge key={major.majorId} variant="info">
                      {major.majorName} · {JOB_MAJOR_RELEVANCE_LABELS[major.relevance]}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card padding="lg">
            <CardHeader className="mb-4">
              <CardTitle>Thông tin chung</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <InfoRow
                icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
                label="Mức lương"
                value={formatJobSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.isSalaryNegotiable)}
              />
              <InfoRow
                icon={<Briefcase className="h-4 w-4" aria-hidden="true" />}
                label="Hình thức làm việc"
                value={`${JOB_EMPLOYMENT_TYPE_LABELS[job.employmentType]} · ${JOB_WORK_MODE_LABELS[job.workMode]}`}
              />
              <InfoRow
                icon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
                label="Cấp bậc"
                value={JOB_LEVEL_LABELS[job.jobLevel]}
              />
              <InfoRow
                icon={<Users className="h-4 w-4" aria-hidden="true" />}
                label="Số lượng tuyển"
                value={String(job.quantity)}
              />
              <InfoRow
                icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                label="Địa điểm"
                value={job.location ?? job.province}
              />
              <InfoRow
                icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
                label="Hạn ứng tuyển"
                value={formatJobDate(job.deadline)}
              />
            </CardContent>
          </Card>

          <Card padding="lg">
            <CardHeader className="mb-4">
              <CardTitle>Doanh nghiệp đăng tin</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {job.company ? (
                <>
                  <div className="flex items-center gap-3">
                    <CompanyLogo src={job.company.logoUrl} name={job.company.name} size="lg" />
                    <div className="flex min-w-0 flex-col">
                      <span className="text-body-sm text-text-tertiary">Tên doanh nghiệp</span>
                      <span className="break-words text-body font-medium text-text-primary">
                        {job.company.name}
                      </span>
                    </div>
                  </div>
                  {job.company.industryName ? (
                    <InfoRow
                      icon={<Briefcase className="h-4 w-4" aria-hidden="true" />}
                      label="Lĩnh vực"
                      value={job.company.industryName}
                    />
                  ) : null}
                  <div className="flex items-center gap-2">
                    <span className="text-body-sm text-text-tertiary">Trạng thái xác minh:</span>
                    <StatusBadge
                      status={job.company.verificationStatus}
                      label={VERIFICATION_STATUS_LABELS[job.company.verificationStatus]}
                    />
                  </div>
                  <InfoRow icon={<Mail className="h-4 w-4" aria-hidden="true" />} label="Email" value={job.company.email} />
                  <InfoRow
                    icon={<Phone className="h-4 w-4" aria-hidden="true" />}
                    label="Điện thoại"
                    value={job.company.phone}
                  />
                  <InfoRow
                    icon={<Globe className="h-4 w-4" aria-hidden="true" />}
                    label="Website"
                    value={job.company.website}
                  />
                  <InfoRow
                    icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                    label="Địa chỉ"
                    value={job.company.address ?? job.company.province}
                  />
                </>
              ) : (
                <p className="text-body-sm text-text-secondary">Không tìm thấy thông tin doanh nghiệp.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={decision !== null}
        onClose={closeModal}
        title={decision === 'REJECTED' ? 'Từ chối tin tuyển dụng' : 'Duyệt đăng tin tuyển dụng'}
        description={
          decision === 'REJECTED'
            ? 'Nhà tuyển dụng sẽ nhận thông báo kèm lý do từ chối.'
            : 'Tin sẽ được đăng công khai và nhà tuyển dụng nhận thông báo kết quả.'
        }
        footer={
          <>
            <Button variant="outline" onClick={closeModal} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant={decision === 'REJECTED' ? 'danger' : 'primary'}
              isLoading={isSubmitting}
              onClick={handleConfirm}
            >
              {decision === 'REJECTED' ? 'Xác nhận từ chối' : 'Xác nhận duyệt đăng'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          {decision === 'REJECTED' ? 'Bạn muốn từ chối tin ' : 'Bạn muốn duyệt đăng tin '}
          <span className="font-semibold text-text-primary">{job.title}</span>?
        </p>
        {decision === 'REJECTED' ? (
          <Textarea
            className="mt-3"
            label="Lý do từ chối"
            required
            rows={4}
            value={reason}
            error={reasonError}
            placeholder="Ví dụ: Mô tả công việc chưa rõ ràng, thiếu thông tin về mức lương."
            onChange={(event) => {
              setReason(event.target.value);
              if (reasonError) setReasonError(undefined);
            }}
          />
        ) : null}
      </Modal>
    </motion.div>
  );
}
