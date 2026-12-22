/**
 * Tập giá trị ENUM dùng chung cho models và tầng nghiệp vụ.
 * Các giá trị phải khớp 100% với thiết kế ENUM trong `pttk-csdl.md`.
 */

export const USER_ROLES = ['STUDENT', 'EMPLOYER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['PENDING_EMAIL', 'ACTIVE', 'LOCKED', 'DISABLED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const OTP_PURPOSES = ['EMAIL_VERIFICATION', 'PASSWORD_RESET'] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

export const SKILL_CATEGORIES = ['TECHNICAL', 'SOFT', 'LANGUAGE'] as const;
export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const PROFILE_VISIBILITIES = ['PUBLIC', 'EMPLOYERS', 'PRIVATE'] as const;
export type ProfileVisibility = (typeof PROFILE_VISIBILITIES)[number];

export const PROFICIENCIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] as const;
export type Proficiency = (typeof PROFICIENCIES)[number];

export const EXPERIENCE_EMPLOYMENT_TYPES = [
  'INTERNSHIP',
  'PART_TIME',
  'FULL_TIME',
  'FREELANCE',
] as const;
export type ExperienceEmploymentType = (typeof EXPERIENCE_EMPLOYMENT_TYPES)[number];

export const JOB_EMPLOYMENT_TYPES = [
  'INTERNSHIP',
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'FREELANCE',
] as const;
export type JobEmploymentType = (typeof JOB_EMPLOYMENT_TYPES)[number];

export const WORK_MODES = ['ONSITE', 'REMOTE', 'HYBRID'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const JOB_LEVELS = ['INTERN', 'FRESHER', 'JUNIOR', 'MIDDLE', 'SENIOR'] as const;
export type JobLevel = (typeof JOB_LEVELS)[number];

export const JOB_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'PUBLISHED',
  'REJECTED',
  'CLOSED',
  'EXPIRED',
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_SKILL_REQUIREMENTS = ['REQUIRED', 'PREFERRED'] as const;
export type JobSkillRequirement = (typeof JOB_SKILL_REQUIREMENTS)[number];

export const JOB_MAJOR_RELEVANCES = ['REQUIRED', 'PREFERRED', 'RELATED'] as const;
export type JobMajorRelevance = (typeof JOB_MAJOR_RELEVANCES)[number];

export const VERIFICATION_STATUSES = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const COMPANY_STATUSES = ['ACTIVE', 'LOCKED'] as const;
export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const RESUME_SOURCE_TYPES = ['BUILT', 'UPLOADED'] as const;
export type ResumeSourceType = (typeof RESUME_SOURCE_TYPES)[number];

export const RESUME_STATUSES = ['ACTIVE', 'ARCHIVED'] as const;
export type ResumeStatus = (typeof RESUME_STATUSES)[number];

export const RESUME_ANALYSIS_STATUSES = [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
  'CONFIRMED',
] as const;
export type ResumeAnalysisStatus = (typeof RESUME_ANALYSIS_STATUSES)[number];

export const APPLICATION_STATUSES = [
  'SUBMITTED',
  'REVIEWING',
  'SHORTLISTED',
  'INTERVIEW',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const INVITATION_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'CANCELLED',
  'EXPIRED',
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const REPORT_TARGET_TYPES = ['USER', 'COMPANY', 'JOB'] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_STATUSES = ['PENDING', 'PROCESSING', 'RESOLVED', 'REJECTED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
