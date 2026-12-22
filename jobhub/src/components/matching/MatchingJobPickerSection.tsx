'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Briefcase, MapPin, Sparkles, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { fadeInUp, hoverLift } from '@/lib/motion';
import { JOB_EMPLOYMENT_TYPE_LABELS, JOB_LEVEL_LABELS, formatJobDate } from '@/components/job/jobLabels';
import type { JobListItemDto } from '@/types/job';

/**
 * Trang chọn tin tuyển dụng để xem gợi ý ứng viên (T13.1 / UC12).
 * Chỉ liệt kê tin đang hoạt động (PUBLISHED còn hạn) của chính nhà tuyển dụng.
 */
export function MatchingJobPickerSection({ jobs }: { jobs: JobListItemDto[] }) {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="inline-flex items-center gap-2 text-h2 font-bold text-text-primary">
          <Sparkles className="h-6 w-6 text-primary-600" aria-hidden="true" />
          Gợi ý ứng viên
        </h1>
        <p className="text-body text-text-secondary">
          Chọn một tin tuyển dụng đang hoạt động để xem danh sách sinh viên phù hợp nhất.
        </p>
      </div>

      {jobs.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Briefcase className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có tin tuyển dụng đang hoạt động"
            description="Bạn cần có tin tuyển dụng đã được duyệt và còn hạn để xem gợi ý ứng viên."
            action={<Button onClick={() => router.push('/company/jobs')}>Quản lý tin tuyển dụng</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job, index) => (
            <motion.div
              key={job.id}
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              {...hoverLift}
              transition={{ ...hoverLift.transition, delay: Math.min(index * 0.04, 0.2) }}
              className="h-full"
            >
              <Card variant="interactive" className="flex h-full flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-h4 font-semibold text-text-primary">{job.title}</h2>
                  <Badge variant="primary">{JOB_EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-sm text-text-tertiary">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {job.location || job.province || 'Toàn quốc'}
                  </span>
                  <span>{JOB_LEVEL_LABELS[job.jobLevel]}</span>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-border-light pt-4">
                  <span className="text-caption text-text-tertiary">
                    Hạn ứng tuyển: {formatJobDate(job.deadline)}
                  </span>
                  <Button
                    size="sm"
                    leftIcon={<Users className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => router.push(`/company/jobs/${job.id}/matching`)}
                  >
                    Xem gợi ý
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
