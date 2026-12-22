import type { Company, Job, JobMajor, JobSkill } from '@/models';
import type { JobDto, JobCompanySummaryDto, JobListItemDto, JobMajorDto, JobSkillDto } from '@/types/job';

/**
 * Chuyển model `Job` (kèm quan hệ) sang DTO dùng chung cho T08 (quản lý tin của nhà
 * tuyển dụng) và T09 (tìm kiếm & xem chi tiết phía Client).
 */

type JobSkillWithSkill = JobSkill & { skill?: { id: number; name: string } | null };
type JobMajorWithMajor = JobMajor & { major?: { id: number; name: string } | null };

/** Quan hệ có thể được `include` kèm khi truy vấn tin tuyển dụng. */
export interface JobWithRelations extends Job {
  company?: Company | null;
  industry?: { id: number; name: string } | null;
  jobSkills?: JobSkillWithSkill[];
  jobMajors?: JobMajorWithMajor[];
}

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function toNumber(value: string | number | null): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Ngày hôm nay theo giờ địa phương (YYYY-MM-DD). */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Tin đã công khai nhưng quá hạn ứng tuyển (BR04) — không bị coi là hết hạn khi còn DRAFT. */
function isJobExpired(job: Job): boolean {
  if (job.status === 'EXPIRED') return true;
  return job.status === 'PUBLISHED' && job.deadline < todayIsoDate();
}

export function toJobSkills(job: JobWithRelations): JobSkillDto[] {
  return (job.jobSkills ?? []).map((item) => ({
    skillId: item.skillId,
    skillName: item.skill?.name ?? '',
    requirementType: item.requirementType,
    minProficiency: item.minProficiency,
  }));
}

export function toJobMajors(job: JobWithRelations): JobMajorDto[] {
  return (job.jobMajors ?? []).map((item) => ({
    majorId: item.majorId,
    majorName: item.major?.name ?? '',
    relevance: item.relevance,
  }));
}

function toCompanySummary(company: Company | null | undefined): JobCompanySummaryDto | null {
  if (!company) return null;
  return {
    id: company.id,
    name: company.name,
    slug: company.slug,
    logoUrl: company.logoUrl,
    province: company.province,
    verificationStatus: company.verificationStatus,
  };
}

export function toJobDto(job: JobWithRelations): JobDto {
  return {
    id: job.id,
    companyId: job.companyId,
    title: job.title,
    slug: job.slug,
    description: job.description,
    requirements: job.requirements,
    benefits: job.benefits,
    industryId: job.industryId,
    industryName: job.industry?.name ?? null,
    employmentType: job.employmentType,
    jobLevel: job.jobLevel,
    workMode: job.workMode,
    salaryMin: toNumber(job.salaryMin),
    salaryMax: toNumber(job.salaryMax),
    salaryCurrency: job.salaryCurrency,
    isSalaryNegotiable: job.isSalaryNegotiable,
    quantity: job.quantity,
    location: job.location,
    province: job.province,
    deadline: job.deadline,
    status: job.status,
    isExpired: isJobExpired(job),
    rejectionReason: job.rejectionReason,
    publishedAt: toIso(job.publishedAt),
    reviewedAt: toIso(job.reviewedAt),
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
    skills: toJobSkills(job),
    majors: toJobMajors(job),
    company: toCompanySummary(job.company),
  };
}

export function toJobListItemDto(job: JobWithRelations): JobListItemDto {
  const company = job.company;
  const skills = (job.jobSkills ?? [])
    .filter((item) => item.skill)
    .map((item) => ({ id: item.skillId, name: item.skill?.name ?? '' }));

  return {
    id: job.id,
    companyId: job.companyId,
    slug: job.slug,
    title: job.title,
    companyName: company?.name ?? '',
    companySlug: company?.slug ?? '',
    companyLogoUrl: company?.logoUrl ?? null,
    companyVerificationStatus: company?.verificationStatus ?? 'PENDING',
    industryId: job.industryId,
    industryName: job.industry?.name ?? null,
    employmentType: job.employmentType,
    jobLevel: job.jobLevel,
    workMode: job.workMode,
    salaryMin: toNumber(job.salaryMin),
    salaryMax: toNumber(job.salaryMax),
    salaryCurrency: job.salaryCurrency,
    isSalaryNegotiable: job.isSalaryNegotiable,
    location: job.location,
    province: job.province,
    deadline: job.deadline,
    status: job.status,
    isExpired: isJobExpired(job),
    publishedAt: toIso(job.publishedAt),
    createdAt: job.createdAt.toISOString(),
    skills,
  };
}
