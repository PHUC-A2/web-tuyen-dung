import type {
  ExperienceEmploymentType,
  Proficiency,
  ProfileVisibility,
  SkillCategory,
  WorkMode,
} from './enums';

/**
 * DTO tìm kiếm & xem hồ sơ sinh viên dành cho nhà tuyển dụng (T10 — UC10).
 * Chỉ trả về hồ sơ trong phạm vi được phép hiển thị (BR09); không lộ thông tin liên hệ.
 */

/** Một mục học vấn hiển thị trong hồ sơ ứng viên. */
export interface CandidateEducationItemDto {
  id: number;
  universityId: number;
  universityName: string | null;
  majorId: number;
  majorName: string | null;
  degree: string | null;
  studyYear: number | null;
  startYear: number;
  endYear: number | null;
  isCurrent: boolean;
  description: string | null;
}

export interface CandidateSkillItemDto {
  skillId: number;
  skillName: string;
  category: SkillCategory;
  proficiency: Proficiency;
  yearsExperience: number;
}

export interface CandidateExperienceItemDto {
  id: number;
  companyName: string;
  position: string;
  employmentType: ExperienceEmploymentType;
  description: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

export interface CandidateProjectItemDto {
  id: number;
  name: string;
  description: string | null;
  role: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  imageUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  isFeatured: boolean;
  skillNames: string[];
}

/** Học vấn đang theo học (tóm tắt cho thẻ ứng viên). */
export interface CandidateCurrentEducationDto {
  universityName: string | null;
  majorName: string | null;
  degree: string | null;
  studyYear: number | null;
}

/** DTO rút gọn cho Candidate Card trong danh sách tìm kiếm. */
export interface CandidateListItemDto {
  userId: number;
  fullName: string;
  avatarUrl: string | null;
  headline: string | null;
  province: string | null;
  desiredPosition: string | null;
  currentEducation: CandidateCurrentEducationDto | null;
  skills: { skillId: number; skillName: string; proficiency: Proficiency }[];
  workModes: WorkMode[];
  experienceCount: number;
  projectCount: number;
}

/** DTO đầy đủ cho trang chi tiết hồ sơ ứng viên. */
export interface CandidateDetailDto {
  userId: number;
  fullName: string;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  province: string | null;
  desiredPosition: string | null;
  desiredSalaryMin: number | null;
  desiredSalaryMax: number | null;
  salaryCurrency: string;
  profileVisibility: ProfileVisibility;
  workModes: WorkMode[];
  educations: CandidateEducationItemDto[];
  skills: CandidateSkillItemDto[];
  experiences: CandidateExperienceItemDto[];
  projects: CandidateProjectItemDto[];
  updatedAt: string | null;
}

/** Bộ lọc tìm kiếm & lọc sinh viên (T10.1). */
export interface CandidateListQuery {
  keyword?: string;
  universityId?: number;
  majorId?: number;
  studyYear?: number;
  skillIds?: number[];
  /** `true` khi chỉ lấy sinh viên đã có kinh nghiệm làm việc/thực tập. */
  hasExperience?: boolean;
  workMode?: WorkMode;
  page: number;
  pageSize: number;
}

/** Kết quả phân trang danh sách ứng viên. */
export interface CandidateListResultDto {
  items: CandidateListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
