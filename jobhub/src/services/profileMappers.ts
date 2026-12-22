import type {
  StudentEducation,
  StudentExperience,
  StudentProfile,
  StudentProject,
  StudentSkill,
  User,
} from '@/models';
import type {
  EducationDto,
  ExperienceDto,
  ProfileUserDto,
  ProjectDto,
  StudentProfileDto,
  StudentSkillDto,
} from '@/types/profile';

/**
 * Chuyển model Sequelize sang DTO dùng chung cho tầng Service → Controller → UI (T04/T05).
 */

/** DECIMAL từ MySQL trả về dạng chuỗi; quy đổi sang số cho client. */
function toNumberOrNull(value: string | null): number | null {
  return value === null ? null : Number(value);
}

export function toProfileUserDto(user: User): ProfileUserDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role,
  };
}

export function toStudentProfileDto(profile: StudentProfile | null): StudentProfileDto | null {
  if (!profile) return null;

  return {
    userId: profile.userId,
    headline: profile.headline,
    bio: profile.bio,
    address: profile.address,
    province: profile.province,
    desiredPosition: profile.desiredPosition,
    desiredSalaryMin: toNumberOrNull(profile.desiredSalaryMin),
    desiredSalaryMax: toNumberOrNull(profile.desiredSalaryMax),
    salaryCurrency: profile.salaryCurrency,
    profileVisibility: profile.profileVisibility,
    updatedAt: profile.updatedAt ? profile.updatedAt.toISOString() : null,
  };
}

export function toEducationDto(education: StudentEducation): EducationDto {
  return {
    id: education.id,
    universityId: education.universityId,
    universityName: education.university?.name ?? null,
    majorId: education.majorId,
    majorName: education.major?.name ?? null,
    degree: education.degree,
    studyYear: education.studyYear,
    startYear: education.startYear,
    endYear: education.endYear,
    isCurrent: education.isCurrent,
    description: education.description,
  };
}

export function toStudentSkillDto(studentSkill: StudentSkill): StudentSkillDto {
  return {
    id: studentSkill.id,
    skillId: studentSkill.skillId,
    skillName: studentSkill.skill?.name ?? '',
    skillCategory: studentSkill.skill?.category ?? 'TECHNICAL',
    proficiency: studentSkill.proficiency,
    yearsExperience: Number(studentSkill.yearsExperience),
  };
}

export function toExperienceDto(experience: StudentExperience): ExperienceDto {
  return {
    id: experience.id,
    companyName: experience.companyName,
    position: experience.position,
    employmentType: experience.employmentType,
    description: experience.description,
    startDate: experience.startDate,
    endDate: experience.endDate,
    isCurrent: experience.isCurrent,
  };
}

export function toProjectDto(project: StudentProject): ProjectDto {
  const skills = project.skills ?? [];
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    role: project.role,
    githubUrl: project.githubUrl,
    demoUrl: project.demoUrl,
    imageUrl: project.imageUrl,
    startDate: project.startDate,
    endDate: project.endDate,
    isFeatured: project.isFeatured,
    skillIds: skills.map((skill) => skill.id),
    skillNames: skills.map((skill) => skill.name),
  };
}
