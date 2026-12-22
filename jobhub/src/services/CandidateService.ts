import { ApiError } from '@/lib/http';
import type {
  Major,
  Skill,
  StudentEducation,
  StudentExperience,
  StudentProfile,
  StudentProject,
  StudentSkill,
  StudentWorkPreference,
  University,
  User,
} from '@/models';
import { CandidateRepository } from '@/repositories';
import type {
  CandidateCurrentEducationDto,
  CandidateDetailDto,
  CandidateEducationItemDto,
  CandidateExperienceItemDto,
  CandidateListQuery,
  CandidateListItemDto,
  CandidateListResultDto,
  CandidateProjectItemDto,
  CandidateSkillItemDto,
} from '@/types/candidate';

/**
 * Nghiệp vụ tìm kiếm & xem hồ sơ sinh viên cho nhà tuyển dụng (T10 — UC10).
 *
 * Tuân thủ BR09: chỉ trả hồ sơ trong phạm vi cho phép (PUBLIC/EMPLOYERS) và không lộ
 * thông tin liên hệ (email/số điện thoại) của sinh viên.
 */

type SkillRow = StudentSkill & { skill?: Skill | null };
type EducationRow = StudentEducation & { university?: University | null; major?: Major | null };
type ProjectRow = StudentProject & { skills?: Skill[] };

/** Người dùng kèm quan hệ hồ sơ dùng để dựng DTO ứng viên. */
export type CandidateUser = User & {
  studentProfile?: StudentProfile | null;
  educations?: EducationRow[];
  studentSkills?: SkillRow[];
  workPreferences?: StudentWorkPreference[];
  experiences?: StudentExperience[];
  projects?: ProjectRow[];
};

/** Chuyển giá trị DECIMAL (chuỗi) sang số, trả `null` khi không có. */
function toNullableNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Điểm ưu tiên kỹ năng theo mức thành thạo để sắp xếp hiển thị. */
const PROFICIENCY_ORDER: Record<string, number> = {
  EXPERT: 4,
  ADVANCED: 3,
  INTERMEDIATE: 2,
  BEGINNER: 1,
};

/** Học vấn "đang theo học" (hoặc mới nhất) dùng cho Candidate Card. */
function pickCurrentEducation(educations: EducationRow[]): EducationRow | null {
  if (educations.length === 0) return null;
  const current = educations.find((item) => item.isCurrent);
  if (current) return current;
  return [...educations].sort((a, b) => (b.studyYear ?? 0) - (a.studyYear ?? 0))[0] ?? null;
}

function toCurrentEducationDto(education: EducationRow | null): CandidateCurrentEducationDto | null {
  if (!education) return null;
  return {
    universityName: education.university?.name ?? null,
    majorName: education.major?.name ?? null,
    degree: education.degree ?? null,
    studyYear: education.studyYear ?? null,
  };
}

/** Dựng Candidate Card rút gọn — dùng chung cho T10.1 và gợi ý ứng viên (T13). */
export function toCandidateListItemDto(user: CandidateUser): CandidateListItemDto {
  const profile = user.studentProfile ?? null;
  const skills = (user.studentSkills ?? [])
    .filter((item) => item.skill)
    .map((item) => ({
      skillId: item.skillId,
      skillName: item.skill?.name ?? '',
      proficiency: item.proficiency,
    }))
    .sort(
      (a, b) =>
        (PROFICIENCY_ORDER[b.proficiency] ?? 0) - (PROFICIENCY_ORDER[a.proficiency] ?? 0) ||
        a.skillId - b.skillId,
    );

  return {
    userId: user.id,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl ?? null,
    headline: profile?.headline ?? null,
    province: profile?.province ?? null,
    desiredPosition: profile?.desiredPosition ?? null,
    currentEducation: toCurrentEducationDto(pickCurrentEducation(user.educations ?? [])),
    skills,
    workModes: (user.workPreferences ?? []).map((item) => item.workMode),
    experienceCount: (user.experiences ?? []).length,
    projectCount: (user.projects ?? []).length,
  };
}

function toEducationDto(education: EducationRow): CandidateEducationItemDto {
  return {
    id: education.id,
    universityId: education.universityId,
    universityName: education.university?.name ?? null,
    majorId: education.majorId,
    majorName: education.major?.name ?? null,
    degree: education.degree ?? null,
    studyYear: education.studyYear ?? null,
    startYear: education.startYear,
    endYear: education.endYear ?? null,
    isCurrent: education.isCurrent,
    description: education.description ?? null,
  };
}

function toSkillDto(skill: SkillRow): CandidateSkillItemDto | null {
  if (!skill.skill) return null;
  return {
    skillId: skill.skillId,
    skillName: skill.skill.name,
    category: skill.skill.category,
    proficiency: skill.proficiency,
    yearsExperience: toNullableNumber(skill.yearsExperience) ?? 0,
  };
}

function toExperienceDto(experience: StudentExperience): CandidateExperienceItemDto {
  return {
    id: experience.id,
    companyName: experience.companyName,
    position: experience.position,
    employmentType: experience.employmentType,
    description: experience.description ?? null,
    startDate: experience.startDate,
    endDate: experience.endDate ?? null,
    isCurrent: experience.isCurrent,
  };
}

function toProjectDto(project: ProjectRow): CandidateProjectItemDto {
  return {
    id: project.id,
    name: project.name,
    description: project.description ?? null,
    role: project.role ?? null,
    githubUrl: project.githubUrl ?? null,
    demoUrl: project.demoUrl ?? null,
    imageUrl: project.imageUrl ?? null,
    startDate: project.startDate ?? null,
    endDate: project.endDate ?? null,
    isFeatured: project.isFeatured,
    skillNames: (project.skills ?? []).map((skill) => skill.name),
  };
}

function toDetailDto(user: CandidateUser): CandidateDetailDto {
  const profile = user.studentProfile ?? null;
  const skills = (user.studentSkills ?? [])
    .map(toSkillDto)
    .filter((item): item is CandidateSkillItemDto => item !== null)
    .sort(
      (a, b) =>
        (PROFICIENCY_ORDER[b.proficiency] ?? 0) - (PROFICIENCY_ORDER[a.proficiency] ?? 0) ||
        a.skillId - b.skillId,
    );

  const experiences = [...(user.experiences ?? [])]
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))
    .map(toExperienceDto);

  const projects = [...(user.projects ?? [])]
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      const aStart = a.startDate ?? '';
      const bStart = b.startDate ?? '';
      return aStart < bStart ? 1 : -1;
    })
    .map(toProjectDto);

  return {
    userId: user.id,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl ?? null,
    headline: profile?.headline ?? null,
    bio: profile?.bio ?? null,
    province: profile?.province ?? null,
    desiredPosition: profile?.desiredPosition ?? null,
    desiredSalaryMin: toNullableNumber(profile?.desiredSalaryMin),
    desiredSalaryMax: toNullableNumber(profile?.desiredSalaryMax),
    salaryCurrency: profile?.salaryCurrency ?? 'VND',
    profileVisibility: profile?.profileVisibility ?? 'EMPLOYERS',
    workModes: (user.workPreferences ?? []).map((item) => item.workMode),
    educations: [...(user.educations ?? [])]
      .sort((a, b) => (a.isCurrent === b.isCurrent ? b.startYear - a.startYear : a.isCurrent ? -1 : 1))
      .map(toEducationDto),
    skills,
    experiences,
    projects,
    updatedAt: profile?.updatedAt ? profile.updatedAt.toISOString() : null,
  };
}

export class CandidateService {
  /** T10.1 — tìm kiếm & lọc sinh viên theo bộ lọc, có phân trang (BR09). */
  static async list(query: CandidateListQuery): Promise<CandidateListResultDto> {
    const { rows, count } = await CandidateRepository.listCandidates(query);
    const ids = rows.map((row) => row.id);

    const detailed = (await CandidateRepository.listWithRelationsByIds(ids)) as CandidateUser[];
    const byId = new Map(detailed.map((item) => [item.id, item]));
    const ordered = ids
      .map((id) => byId.get(id))
      .filter((item): item is CandidateUser => item !== undefined);

    return {
      items: ordered.map(toCandidateListItemDto),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
    };
  }

  /** T10.2 — chi tiết hồ sơ sinh viên trong phạm vi được phép hiển thị; 404 nếu ngoài quyền. */
  static async getDetail(userId: number): Promise<CandidateDetailDto> {
    const user = (await CandidateRepository.findVisibleById(userId)) as CandidateUser | null;
    if (!user) {
      throw new ApiError(404, 'Không tìm thấy hồ sơ ứng viên hoặc hồ sơ không được phép xem.');
    }
    return toDetailDto(user);
  }
}
