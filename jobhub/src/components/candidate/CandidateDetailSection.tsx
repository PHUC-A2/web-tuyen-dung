'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Briefcase,
  CalendarRange,
  Code,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  MapPin,
  Send,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Avatar, Badge, Button, Card, CardTitle, EmptyState, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { InviteCandidateModal } from '@/components/invitation/InviteCandidateModal';
import { formatJobDate, JOB_WORK_MODE_LABELS } from '@/components/job/jobLabels';
import {
  EXPERIENCE_EMPLOYMENT_TYPE_LABELS,
  PROFILE_VISIBILITY_LABELS,
  PROFICIENCY_LABELS,
  SKILL_CATEGORY_LABELS,
  formatDesiredSalary,
  formatPeriod,
} from './candidateLabels';
import type { CandidateDetailDto, CandidateListItemDto } from '@/types/candidate';
import type { SkillCategory } from '@/types/enums';

/**
 * Chi tiết hồ sơ ứng viên dành cho nhà tuyển dụng (T10.2 / UC10).
 * Hiển thị học vấn, kỹ năng, kinh nghiệm và dự án; CTA lưu hồ sơ (T15.1) và mời ứng tuyển (T15.2).
 */
export function CandidateDetailSection({ candidate }: { candidate: CandidateDetailDto }) {
  const toast = useToast();
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const salaryLabel = formatDesiredSalary(
    candidate.desiredSalaryMin,
    candidate.desiredSalaryMax,
    candidate.salaryCurrency,
  );

  // Thẻ ứng viên rút gọn phục vụ hộp thoại mời ứng tuyển (T15.2).
  const candidateListItem: CandidateListItemDto = {
    userId: candidate.userId,
    fullName: candidate.fullName,
    avatarUrl: candidate.avatarUrl,
    headline: candidate.headline,
    province: candidate.province,
    desiredPosition: candidate.desiredPosition,
    currentEducation: null,
    skills: candidate.skills.map((skill) => ({
      skillId: skill.skillId,
      skillName: skill.skillName,
      proficiency: skill.proficiency,
    })),
    workModes: candidate.workModes,
    experienceCount: candidate.experiences.length,
    projectCount: candidate.projects.length,
  };

  async function handleSave() {
    setIsSaving(true);
    try {
      await apiRequest('/api/saved-candidates', { method: 'POST', body: { studentId: candidate.userId } });
      setIsSaved(true);
      toast.success('Đã lưu hồ sơ', `Hồ sơ của ${candidate.fullName} đã được thêm vào danh sách đã lưu.`);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409) {
        setIsSaved(true);
        toast.info('Hồ sơ đã được lưu', 'Ứng viên này đã có trong danh sách hồ sơ đã lưu của bạn.');
      } else {
        toast.error(
          'Lưu hồ sơ thất bại',
          error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
        );
      }
    } finally {
      setIsSaving(false);
    }
  }

  const skillsByCategory = candidate.skills.reduce<Record<string, typeof candidate.skills>>((acc, skill) => {
    const key = skill.category;
    acc[key] = acc[key] ? [...acc[key], skill] : [skill];
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/company/candidates"
        className="inline-flex w-fit items-center gap-1.5 text-body-sm font-medium text-text-secondary transition-colors duration-150 ease-out hover:text-primary-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại danh sách ứng viên
      </Link>

      <Card padding="lg" className="flex flex-col gap-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar size="xl" name={candidate.fullName} src={candidate.avatarUrl} />
            <div className="flex flex-col gap-2">
              <h1 className="text-h2 font-bold text-text-primary">{candidate.fullName}</h1>
              {candidate.headline ? (
                <p className="text-body text-text-secondary">{candidate.headline}</p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">{PROFILE_VISIBILITY_LABELS[candidate.profileVisibility]}</Badge>
                {candidate.workModes.map((mode) => (
                  <Badge key={mode} variant="info">
                    {JOB_WORK_MODE_LABELS[mode]}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              disabled={isSaved || isSaving}
              isLoading={isSaving}
              leftIcon={
                isSaved ? (
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                )
              }
              onClick={handleSave}
            >
              {isSaved ? 'Đã lưu' : 'Lưu hồ sơ'}
            </Button>
            <Button
              leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              onClick={() => setInviteOpen(true)}
            >
              Mời ứng tuyển
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-light pt-4 text-body-sm text-text-secondary">
          {candidate.desiredPosition ? (
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-text-muted" aria-hidden="true" />
              {candidate.desiredPosition}
            </span>
          ) : null}
          {candidate.province ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-text-muted" aria-hidden="true" />
              {candidate.province}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Wallet className="h-4 w-4 text-text-muted" aria-hidden="true" />
            {salaryLabel}
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card padding="lg" className="flex flex-col gap-3">
            <CardTitle>Giới thiệu</CardTitle>
            {candidate.bio ? (
              <p className="whitespace-pre-line text-body text-text-secondary">{candidate.bio}</p>
            ) : (
              <p className="text-body-sm text-text-tertiary">Ứng viên chưa cập nhật phần giới thiệu.</p>
            )}
          </Card>

          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle className="inline-flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Học vấn
            </CardTitle>
            {candidate.educations.length === 0 ? (
              <p className="text-body-sm text-text-tertiary">Chưa có thông tin học vấn.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {candidate.educations.map((education) => (
                  <li key={education.id} className="flex flex-col gap-1 border-l-2 border-primary-200 pl-4">
                    <span className="text-body font-semibold text-text-primary">
                      {education.universityName ?? 'Trường học'}
                    </span>
                    <span className="text-body-sm text-text-secondary">
                      {[education.majorName, education.degree].filter(Boolean).join(' • ') || 'Ngành học'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-caption text-text-tertiary">
                      <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                      {education.isCurrent
                        ? `${education.startYear} - Hiện tại`
                        : `${education.startYear} - ${education.endYear ?? ''}`}
                      {education.studyYear ? ` • Năm ${education.studyYear}` : ''}
                    </span>
                    {education.description ? (
                      <p className="text-body-sm text-text-secondary">{education.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle className="inline-flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Kinh nghiệm làm việc
            </CardTitle>
            {candidate.experiences.length === 0 ? (
              <p className="text-body-sm text-text-tertiary">Ứng viên chưa có kinh nghiệm làm việc.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {candidate.experiences.map((experience) => (
                  <li key={experience.id} className="flex flex-col gap-1 border-l-2 border-primary-200 pl-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-body font-semibold text-text-primary">{experience.position}</span>
                      <Badge variant="neutral">
                        {EXPERIENCE_EMPLOYMENT_TYPE_LABELS[experience.employmentType]}
                      </Badge>
                    </div>
                    <span className="text-body-sm text-text-secondary">{experience.companyName}</span>
                    <span className="inline-flex items-center gap-1.5 text-caption text-text-tertiary">
                      <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatPeriod(experience.startDate, experience.endDate, experience.isCurrent)}
                    </span>
                    {experience.description ? (
                      <p className="text-body-sm text-text-secondary">{experience.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle className="inline-flex items-center gap-2">
              <FolderGit2 className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Dự án & Portfolio
            </CardTitle>
            {candidate.projects.length === 0 ? (
              <p className="text-body-sm text-text-tertiary">Ứng viên chưa có dự án nào.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {candidate.projects.map((project) => (
                  <li key={project.id}>
                    <Card variant="standard" padding="sm" className="flex h-full flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-body font-semibold text-text-primary">{project.name}</span>
                        {project.isFeatured ? <Badge variant="primary">Nổi bật</Badge> : null}
                      </div>
                      {project.role ? (
                        <span className="text-body-sm text-text-secondary">{project.role}</span>
                      ) : null}
                      {project.startDate || project.endDate ? (
                        <span className="inline-flex items-center gap-1.5 text-caption text-text-tertiary">
                          <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatPeriod(project.startDate, project.endDate)}
                        </span>
                      ) : null}
                      {project.description ? (
                        <p className="line-clamp-3 text-body-sm text-text-secondary">{project.description}</p>
                      ) : null}
                      {project.skillNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {project.skillNames.map((name) => (
                            <Badge key={name} variant="neutral">
                              {name}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                      {project.githubUrl || project.demoUrl ? (
                        <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
                          {project.githubUrl ? (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center gap-1.5 text-body-sm font-medium text-text-link hover:underline"
                            >
                              <Code className="h-4 w-4" aria-hidden="true" />
                              GitHub
                            </a>
                          ) : null}
                          {project.demoUrl ? (
                            <a
                              href={project.demoUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center gap-1.5 text-body-sm font-medium text-text-link hover:underline"
                            >
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                              Xem demo
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle className="inline-flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Kỹ năng
            </CardTitle>
            {candidate.skills.length === 0 ? (
              <EmptyState
                title="Chưa có kỹ năng"
                description="Ứng viên chưa cập nhật kỹ năng nào."
                className="py-6"
              />
            ) : (
              <div className="flex flex-col gap-4">
                {(Object.keys(skillsByCategory) as SkillCategory[]).map((category) => (
                  <div key={category} className="flex flex-col gap-2">
                    <span className="text-caption font-semibold uppercase tracking-wide text-text-tertiary">
                      {SKILL_CATEGORY_LABELS[category] ?? category}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {skillsByCategory[category].map((skill) => (
                        <Badge key={skill.skillId} variant="neutral">
                          {skill.skillName}
                          <span className="font-normal text-text-tertiary">
                            · {PROFICIENCY_LABELS[skill.proficiency]}
                          </span>
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card padding="lg" className="flex flex-col gap-3">
            <CardTitle>Mong muốn làm việc</CardTitle>
            <div className="flex flex-col gap-2 text-body-sm">
              <span className="flex items-center justify-between gap-3">
                <span className="text-text-secondary">Hình thức</span>
                <span className="text-text-primary">
                  {candidate.workModes.length > 0
                    ? candidate.workModes.map((mode) => JOB_WORK_MODE_LABELS[mode]).join(', ')
                    : 'Chưa cập nhật'}
                </span>
              </span>
              <span className="flex items-center justify-between gap-3">
                <span className="text-text-secondary">Vị trí mong muốn</span>
                <span className="text-right text-text-primary">{candidate.desiredPosition ?? 'Chưa cập nhật'}</span>
              </span>
              <span className="flex items-center justify-between gap-3">
                <span className="text-text-secondary">Mức lương</span>
                <span className="text-right text-text-primary">{salaryLabel}</span>
              </span>
              <span className="flex items-center justify-between gap-3">
                <span className="text-text-secondary">Địa điểm</span>
                <span className="text-right text-text-primary">{candidate.province ?? 'Chưa cập nhật'}</span>
              </span>
            </div>
            {candidate.updatedAt ? (
              <span className="border-t border-border-light pt-3 text-caption text-text-tertiary">
                Cập nhật lần cuối: {formatJobDate(candidate.updatedAt)}
              </span>
            ) : null}
          </Card>
        </div>
      </div>

      <InviteCandidateModal
        candidate={candidateListItem}
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
      />
    </div>
  );
}
