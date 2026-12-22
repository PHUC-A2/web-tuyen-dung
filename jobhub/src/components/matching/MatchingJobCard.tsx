'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { BadgeCheck, Building2, CalendarClock, MapPin } from 'lucide-react';
import { Badge, Button, Card, CompanyLogo } from '@/components/ui';
import { fadeInUp, hoverLift } from '@/lib/motion';
import {
  JOB_EMPLOYMENT_TYPE_LABELS,
  JOB_LEVEL_LABELS,
  JOB_WORK_MODE_LABELS,
  formatJobDate,
  formatJobSalary,
} from '@/components/job/jobLabels';
import { MatchExplanation } from './MatchExplanation';
import { MatchScoreBadge } from './MatchScoreBadge';
import type { MatchingJobSuggestionDto } from '@/types/matching';

/**
 * Matching Card việc làm gợi ý cho sinh viên (T12.2 / UC11):
 * Job Card kèm % phù hợp, badge mức phù hợp và lý do; dùng Highlighted Card cho kết quả cao.
 */
export function MatchingJobCard({
  suggestion,
  index = 0,
}: {
  suggestion: MatchingJobSuggestionDto;
  index?: number;
}) {
  const router = useRouter();
  const { job } = suggestion;
  const isHighlighted = suggestion.level === 'VERY_HIGH' || suggestion.level === 'GOOD';
  const locationLabel = job.location || job.province || 'Toàn quốc';
  const visibleSkills = job.skills.slice(0, 4);
  const remainingSkills = job.skills.length - visibleSkills.length;

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      {...hoverLift}
      transition={{ ...hoverLift.transition, delay: Math.min(index * 0.04, 0.2) }}
      className="h-full"
    >
      <Card variant={isHighlighted ? 'highlighted' : 'interactive'} className="flex h-full flex-col gap-4">
        <div className="flex items-start gap-3">
          <CompanyLogo src={job.companyLogoUrl} name={job.companyName} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-h4 font-semibold text-text-primary">{job.title}</h3>
              <MatchScoreBadge score={suggestion.score} level={suggestion.level} />
            </div>
            <p className="inline-flex items-center gap-1.5 text-body-sm text-text-secondary">
              <Building2 className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <span className="truncate">{job.companyName}</span>
              {job.companyVerificationStatus === 'VERIFIED' ? (
                <BadgeCheck className="h-4 w-4 shrink-0 text-success" aria-label="Doanh nghiệp đã xác minh" />
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-sm text-text-tertiary">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {locationLabel}
          </span>
          <span>{JOB_WORK_MODE_LABELS[job.workMode]}</span>
          <span>{JOB_LEVEL_LABELS[job.jobLevel]}</span>
          <Badge variant="primary">{JOB_EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
        </div>

        {visibleSkills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {visibleSkills.map((skill) => (
              <Badge key={skill.id} variant="neutral">
                {skill.name}
              </Badge>
            ))}
            {remainingSkills > 0 ? <Badge variant="neutral">+{remainingSkills}</Badge> : null}
          </div>
        ) : null}

        <MatchExplanation explanation={suggestion.explanation} />

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border-light pt-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-body font-semibold text-primary-700">
              {formatJobSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.isSalaryNegotiable)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-caption text-text-tertiary">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Hạn ứng tuyển: {formatJobDate(job.deadline)}
            </span>
          </div>
          <Button size="sm" onClick={() => router.push(`/jobs/${job.slug}`)}>
            Xem chi tiết
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}
