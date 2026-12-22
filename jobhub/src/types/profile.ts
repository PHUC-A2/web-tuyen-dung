import type {
  ExperienceEmploymentType,
  Proficiency,
  ProfileVisibility,
  SkillCategory,
  UserRole,
  WorkMode,
} from './enums';

/**
 * DTO hồ sơ sinh viên dùng chung cho Service, API và UI (T04 — hồ sơ/học vấn,
 * T05 — kỹ năng/kinh nghiệm/dự án/hình thức làm việc).
 */

/** Thông tin tài khoản hiển thị trong hồ sơ (không có mật khẩu/hash). */
export interface ProfileUserDto {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
}

export interface StudentProfileDto {
  userId: number;
  headline: string | null;
  bio: string | null;
  address: string | null;
  province: string | null;
  desiredPosition: string | null;
  desiredSalaryMin: number | null;
  desiredSalaryMax: number | null;
  salaryCurrency: string;
  profileVisibility: ProfileVisibility;
  updatedAt: string | null;
}

export interface ProfileDetailDto {
  user: ProfileUserDto;
  profile: StudentProfileDto | null;
}

/** Mục danh mục (trường học, ngành học, kỹ năng) để đổ vào hộp chọn. */
export interface CatalogOptionDto {
  id: number;
  name: string;
  code?: string | null;
  category?: SkillCategory;
}

export interface EducationDto {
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

export interface StudentSkillDto {
  id: number;
  skillId: number;
  skillName: string;
  skillCategory: SkillCategory;
  proficiency: Proficiency;
  yearsExperience: number;
}

export interface ExperienceDto {
  id: number;
  companyName: string;
  position: string;
  employmentType: ExperienceEmploymentType;
  description: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

export interface ProjectDto {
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
  skillIds: number[];
  skillNames: string[];
}

export interface WorkPreferenceDto {
  workMode: WorkMode;
}
