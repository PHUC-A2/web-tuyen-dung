'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronLeft,
  MapPin,
  Send,
  Users,
} from 'lucide-react';
import { Badge, Breadcrumb, Button, Card, useToast } from '@/components/ui';
import { useAuth } from '@/components/shared';
import { ApplyApplicationModal } from '@/components/application/ApplyApplicationModal';
import { fadeInUp } from '@/lib/motion';
import {
  JOB_EMPLOYMENT_TYPE_LABELS,
  JOB_LEVEL_LABELS,
  JOB_MAJOR_RELEVANCE_LABELS,
  JOB_SKILL_REQUIREMENT_LABELS,
  JOB_WORK_MODE_LABELS,
  formatJobDate,
  formatJobSalary,
} from './jobLabels';
import type { JobDto } from '@/types/job';

/** Trang chi tiết tin tuyển dụng công khai (T09.2 / UC13). */
export function JobDetailSection({ job }: { job: JobDto }) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [applyOpen, setApplyOpen] = useState(false);

  const locationLabel = job.location || job.province || 'Toàn quốc';

  function handleApply() {
    if (!user) {
      toast.info(
        'Ứng tuyển vị trí này',
        'Vui lòng đăng nhập bằng tài khoản sinh viên và chọn CV để ứng tuyển.',
      );
      return;
    }
    if (user.role !== 'STUDENT') {
      toast.info('Không thể ứng tuyển', 'Chỉ tài khoản sinh viên mới có thể ứng tuyển vào tin tuyển dụng.');
      return;
    }
    setApplyOpen(true);
  }

  function handleSave() {
    toast.info('Lưu việc làm', 'Đăng nhập bằng tài khoản sinh viên để lưu việc làm vào danh sách của bạn.');
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="app-container flex flex-col gap-6 py-10">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', href: '/' },
          { label: 'Việc làm', href: '/jobs' },
          { label: job.title },
        ]}
      />

      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex w-fit items-center gap-1.5 text-body-sm text-text-secondary transition-colors duration-150 ease-out hover:text-primary-700"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại danh sách
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        {/* Nội dung chính */}
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-2">
                <h1 className="text-h2 font-bold text-text-primary">{job.title}</h1>
                <p className="inline-flex items-center gap-1.5 text-body text-text-secondary">
                  <Building2 className="h-4 w-4 text-text-muted" aria-hidden="true" />
                  {job.company?.name ?? 'Doanh nghiệp'}
                  {job.company?.verificationStatus === 'VERIFIED' ? (
                    <BadgeCheck className="h-4 w-4 text-success" aria-label="Doanh nghiệp đã xác minh" />
                  ) : null}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant="primary">{JOB_EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
              <Badge variant="neutral">{JOB_LEVEL_LABELS[job.jobLevel]}</Badge>
              <Badge variant="neutral">{JOB_WORK_MODE_LABELS[job.workMode]}</Badge>
              {job.industryName ? <Badge variant="info">{job.industryName}</Badge> : null}
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-border-light pt-4 sm:grid-cols-3">
              <InfoItem
                icon={<Briefcase className="h-4 w-4" aria-hidden="true" />}
                label="Mức lương"
                value={formatJobSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.isSalaryNegotiable)}
                highlight
              />
              <InfoItem
                icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                label="Địa điểm"
                value={locationLabel}
              />
              <InfoItem
                icon={<Users className="h-4 w-4" aria-hidden="true" />}
                label="Số lượng tuyển"
                value={`${job.quantity} người`}
              />
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-h4 font-semibold text-text-primary">Mô tả công việc</h2>
            <p className="whitespace-pre-line text-body text-text-secondary">{job.description}</p>
          </Card>

          {job.requirements ? (
            <Card className="flex flex-col gap-3">
              <h2 className="text-h4 font-semibold text-text-primary">Yêu cầu ứng viên</h2>
              <p className="whitespace-pre-line text-body text-text-secondary">{job.requirements}</p>
            </Card>
          ) : null}

          {job.benefits ? (
            <Card className="flex flex-col gap-3">
              <h2 className="text-h4 font-semibold text-text-primary">Quyền lợi</h2>
              <p className="whitespace-pre-line text-body text-text-secondary">{job.benefits}</p>
            </Card>
          ) : null}

          {job.skills.length > 0 ? (
            <Card className="flex flex-col gap-3">
              <h2 className="text-h4 font-semibold text-text-primary">Kỹ năng yêu cầu</h2>
              <ul className="flex flex-col gap-2">
                {job.skills.map((skill) => (
                  <li key={skill.skillId} className="flex flex-wrap items-center gap-2">
                    <span className="text-body text-text-primary">{skill.skillName}</span>
                    <Badge variant={skill.requirementType === 'REQUIRED' ? 'warning' : 'neutral'}>
                      {JOB_SKILL_REQUIREMENT_LABELS[skill.requirementType]}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {job.majors.length > 0 ? (
            <Card className="flex flex-col gap-3">
              <h2 className="text-h4 font-semibold text-text-primary">Ngành học phù hợp</h2>
              <ul className="flex flex-col gap-2">
                {job.majors.map((major) => (
                  <li key={major.majorId} className="flex flex-wrap items-center gap-2">
                    <span className="text-body text-text-primary">{major.majorName}</span>
                    <Badge variant="neutral">{JOB_MAJOR_RELEVANCE_LABELS[major.relevance]}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        {/* Cột bên: thông tin doanh nghiệp & CTA */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <Card className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-secondary">
                {job.company?.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={job.company.logoUrl}
                    alt={`Logo ${job.company.name}`}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <Building2 className="h-6 w-6 text-text-muted" aria-hidden="true" />
                )}
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-body font-semibold text-text-primary">
                  {job.company?.name ?? 'Doanh nghiệp'}
                </span>
                {job.company?.province ? (
                  <span className="inline-flex items-center gap-1.5 text-body-sm text-text-tertiary">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {job.company.province}
                  </span>
                ) : null}
              </div>
            </div>
            {job.company?.verificationStatus === 'VERIFIED' ? (
              <p className="inline-flex items-center gap-2 text-body-sm text-success">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                Doanh nghiệp đã được xác minh.
              </p>
            ) : null}
          </Card>

          <Card className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-body-sm text-text-secondary">Hạn ứng tuyển</span>
              <span className="inline-flex items-center gap-2 text-body font-semibold text-text-primary">
                <CalendarClock className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {formatJobDate(job.deadline)}
              </span>
            </div>

            {job.isExpired ? (
              <p className="rounded-md border border-warning/30 bg-warning-bg px-3 py-2 text-body-sm text-warning">
                Tin tuyển dụng đã hết hạn ứng tuyển.
              </p>
            ) : null}

            <Button
              fullWidth
              size="lg"
              disabled={job.isExpired}
              leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              onClick={handleApply}
            >
              Ứng tuyển ngay
            </Button>
            <Button
              fullWidth
              variant="outline"
              leftIcon={<Bookmark className="h-4 w-4" aria-hidden="true" />}
              onClick={handleSave}
            >
              Lưu việc làm
            </Button>
          </Card>
        </aside>
      </div>

      <ApplyApplicationModal job={job} open={applyOpen} onClose={() => setApplyOpen(false)} />
    </motion.div>
  );
}

function InfoItem({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="inline-flex items-center gap-1.5 text-body-sm text-text-tertiary">
        {icon}
        {label}
      </span>
      <span className={highlight ? 'text-body font-semibold text-primary-700' : 'text-body font-medium text-text-primary'}>
        {value}
      </span>
    </div>
  );
}
