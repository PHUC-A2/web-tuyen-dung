'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Briefcase, FolderGit2, GraduationCap, MapPin } from 'lucide-react';
import { Avatar, Badge, Card } from '@/components/ui';
import { fadeInUp, hoverLift } from '@/lib/motion';
import { JOB_WORK_MODE_LABELS } from '@/components/job/jobLabels';
import { PROFICIENCY_LABELS } from './candidateLabels';
import type { CandidateListItemDto } from '@/types/candidate';

/** Thẻ hồ sơ ứng viên (Student Profile Card) cho danh sách tìm kiếm (T10.1 / UC10). */
export function CandidateCard({ candidate, index = 0 }: { candidate: CandidateListItemDto; index?: number }) {
  const visibleSkills = candidate.skills.slice(0, 4);
  const remainingSkills = candidate.skills.length - visibleSkills.length;
  const education = candidate.currentEducation;
  const educationLabel = education
    ? [education.universityName, education.majorName].filter(Boolean).join(' • ')
    : null;

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      {...hoverLift}
      transition={{ ...hoverLift.transition, delay: Math.min(index * 0.04, 0.2) }}
      className="h-full"
    >
      <Link
        href={`/company/candidates/${candidate.userId}`}
        className="block h-full focus:outline-none"
      >
        <Card variant="interactive" className="flex h-full flex-col gap-4">
          <div className="flex items-start gap-3">
            <Avatar size="lg" name={candidate.fullName} src={candidate.avatarUrl} />
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="truncate text-h4 font-semibold text-text-primary">{candidate.fullName}</h3>
              {candidate.headline ? (
                <p className="line-clamp-2 text-body-sm text-text-secondary">{candidate.headline}</p>
              ) : candidate.desiredPosition ? (
                <p className="truncate text-body-sm text-text-secondary">{candidate.desiredPosition}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-body-sm text-text-tertiary">
            {educationLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                <span className="truncate">{educationLabel}</span>
              </span>
            ) : null}
            {candidate.province ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                {candidate.province}
              </span>
            ) : null}
          </div>

          {visibleSkills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {visibleSkills.map((skill) => (
                <Badge key={skill.skillId} variant="neutral">
                  {skill.skillName}
                  <span className="font-normal text-text-tertiary">
                    · {PROFICIENCY_LABELS[skill.proficiency]}
                  </span>
                </Badge>
              ))}
              {remainingSkills > 0 ? <Badge variant="neutral">+{remainingSkills}</Badge> : null}
            </div>
          ) : null}

          {candidate.workModes.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {candidate.workModes.map((mode) => (
                <Badge key={mode} variant="info">
                  {JOB_WORK_MODE_LABELS[mode]}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border-light pt-4 text-body-sm text-text-tertiary">
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              {candidate.experienceCount} kinh nghiệm
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FolderGit2 className="h-4 w-4" aria-hidden="true" />
              {candidate.projectCount} dự án
            </span>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}
