import {
  APPLICATION_STATUSES,
  EXPERIENCE_EMPLOYMENT_TYPES,
  INVITATION_STATUSES,
  JOB_EMPLOYMENT_TYPES,
  JOB_LEVELS,
  JOB_MAJOR_RELEVANCES,
  JOB_SKILL_REQUIREMENTS,
  JOB_STATUSES,
  PROFILE_VISIBILITIES,
  PROFICIENCIES,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  SKILL_CATEGORIES,
  USER_ROLES,
  USER_STATUSES,
  VERIFICATION_STATUSES,
  WORK_MODES,
  type ApplicationStatus,
  type InvitationStatus,
  type ExperienceEmploymentType,
  type JobEmploymentType,
  type JobLevel,
  type JobMajorRelevance,
  type JobSkillRequirement,
  type JobStatus,
  type Proficiency,
  type ProfileVisibility,
  type ReportStatus,
  type ReportTargetType,
  type SkillCategory,
  type UserRole,
  type UserStatus,
  type VerificationStatus,
  type WorkMode,
} from '@/types/enums';
import type { CandidateListQuery } from '@/types/candidate';
import type { JobListQuery } from '@/types/job';
import {
  EMPLOYER_APPLICATION_STATUSES,
  type ApplicationListQuery,
  type EmployerApplicationStatus,
} from '@/types/application';
import {
  MATCHING_LEVELS,
  MATCHING_RECALCULATE_SCOPES,
  type MatchingLevel,
  type MatchingRecalculateScope,
  type MatchingSuggestionQuery,
} from '@/types/matching';
import type { InvitationListQuery } from '@/types/invitation';
import type { SavedCandidateListQuery } from '@/types/savedCandidate';
import type { NotificationListQuery } from '@/types/notification';
import {
  ADMIN_COMPANY_DECISIONS,
  type AdminCompanyDecision,
  type AdminCompanyListQuery,
  type AdminUserListQuery,
  type AdminUserUpdateValues,
} from '@/types/admin';
import { ADMIN_JOB_DECISIONS, type AdminJobDecision, type AdminJobListQuery } from '@/types/adminJob';
import { CATALOG_TYPES, type AdminCatalogListQuery, type AdminCatalogValues, type CatalogType } from '@/types/catalog';
import { ADMIN_REPORT_DECISIONS, type AdminReportDecision, type AdminReportListQuery } from '@/types/report';
import type { AdminStatisticsQuery } from '@/types/adminStatistics';
import type { AdminAuditLogListQuery } from '@/types/adminAuditLog';
import type { MatchingConfigValues } from '@/types/matching';
import {
  RESUME_TEMPLATES,
  type ResumeContentDto,
  type ResumeExtractedData,
  type ResumeTemplate,
} from '@/types/resume';

/**
 * Kiểm tra dữ liệu biểu mẫu (dùng chung cho client và server).
 * Toàn bộ thông báo lỗi bằng tiếng Việt theo quy ước UI/UX của dự án.
 */

export type FieldErrors = Record<string, string>;

export interface ValidationResult<T> {
  values: T;
  errors: FieldErrors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PATTERN = /^\d{6}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value) && value.length <= 191;
}

/** Chính sách mật khẩu: tối thiểu 8 ký tự, có cả chữ và số. */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Mật khẩu phải có ít nhất 8 ký tự.';
  }
  if (password.length > 72) {
    return 'Mật khẩu không được vượt quá 72 ký tự.';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Mật khẩu phải bao gồm cả chữ và số.';
  }
  return null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/* -------------------------------------------------------------------------- */
/* Đăng ký (UC01)                                                             */
/* -------------------------------------------------------------------------- */

export interface RegisterValues {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}

export function validateRegisterInput(input: Record<string, unknown>): ValidationResult<RegisterValues> {
  const fullName = asString(input.fullName);
  const email = asString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';
  const role = asString(input.role).toUpperCase();

  const errors: FieldErrors = {};

  if (!fullName) {
    errors.fullName = 'Vui lòng nhập họ và tên.';
  } else if (fullName.length > 150) {
    errors.fullName = 'Họ và tên không được vượt quá 150 ký tự.';
  }

  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }

  if (!password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else {
    const strengthError = validatePasswordStrength(password);
    if (strengthError) errors.password = strengthError;
  }

  if (confirmPassword && confirmPassword !== password) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  }

  // Chỉ cho phép đăng ký Sinh viên hoặc Nhà tuyển dụng, không cho tự đăng ký Admin.
  const allowedRoles: UserRole[] = ['STUDENT', 'EMPLOYER'];
  if (!role || !USER_ROLES.includes(role as UserRole) || !allowedRoles.includes(role as UserRole)) {
    errors.role = 'Vui lòng chọn loại tài khoản.';
  }

  return {
    values: { fullName, email, password, role: (role as UserRole) || 'STUDENT' },
    errors,
  };
}

/* -------------------------------------------------------------------------- */
/* Đăng nhập (UC02)                                                           */
/* -------------------------------------------------------------------------- */

export interface LoginValues {
  email: string;
  password: string;
}

export function validateLoginInput(input: Record<string, unknown>): ValidationResult<LoginValues> {
  const email = asString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';

  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  if (!password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  }

  return { values: { email, password }, errors };
}

/* -------------------------------------------------------------------------- */
/* OTP                                                                        */
/* -------------------------------------------------------------------------- */

export interface VerifyEmailValues {
  email: string;
  code: string;
}

export function validateVerifyEmailInput(input: Record<string, unknown>): ValidationResult<VerifyEmailValues> {
  const email = asString(input.email).toLowerCase();
  const code = asString(input.code);

  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  if (!code) {
    errors.code = 'Vui lòng nhập mã OTP.';
  } else if (!OTP_PATTERN.test(code)) {
    errors.code = 'Mã OTP phải gồm 6 chữ số.';
  }

  return { values: { email, code }, errors };
}

export interface EmailValues {
  email: string;
}

export function validateEmailInput(input: Record<string, unknown>): ValidationResult<EmailValues> {
  const email = asString(input.email).toLowerCase();
  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  return { values: { email }, errors };
}

/* -------------------------------------------------------------------------- */
/* Đặt lại / đổi mật khẩu                                                     */
/* -------------------------------------------------------------------------- */

export interface ResetPasswordValues {
  email: string;
  code: string;
  newPassword: string;
}

export function validateResetPasswordInput(input: Record<string, unknown>): ValidationResult<ResetPasswordValues> {
  const email = asString(input.email).toLowerCase();
  const code = asString(input.code);
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';

  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  if (!code) {
    errors.code = 'Vui lòng nhập mã OTP.';
  } else if (!OTP_PATTERN.test(code)) {
    errors.code = 'Mã OTP phải gồm 6 chữ số.';
  }
  if (!newPassword) {
    errors.newPassword = 'Vui lòng nhập mật khẩu mới.';
  } else {
    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) errors.newPassword = strengthError;
  }
  if (confirmPassword && confirmPassword !== newPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  }

  return { values: { email, code, newPassword }, errors };
}

export interface ChangePasswordValues {
  currentPassword: string;
  newPassword: string;
}

export function validateChangePasswordInput(input: Record<string, unknown>): ValidationResult<ChangePasswordValues> {
  const currentPassword = typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';

  const errors: FieldErrors = {};
  if (!currentPassword) {
    errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
  }
  if (!newPassword) {
    errors.newPassword = 'Vui lòng nhập mật khẩu mới.';
  } else {
    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) errors.newPassword = strengthError;
    else if (newPassword === currentPassword) {
      errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    }
  }
  if (confirmPassword && confirmPassword !== newPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  }

  return { values: { currentPassword, newPassword }, errors };
}

/* -------------------------------------------------------------------------- */
/* Hồ sơ sinh viên (T04.1) & Học vấn (T04.2)                                  */
/* -------------------------------------------------------------------------- */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_PATTERN = /^[0-9+\-\s().]{8,20}$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;
const CURRENT_YEAR = new Date().getFullYear();

/** Chuỗi tùy chọn: rỗng → null, vượt độ dài → đánh dấu lỗi qua tham số trả về. */
function asOptionalString(value: unknown, maxLength: number, label: string): { value: string | null; error?: string } {
  const raw = asString(value);
  if (!raw) return { value: null };
  if (raw.length > maxLength) {
    return { value: null, error: `${label} không được vượt quá ${maxLength} ký tự.` };
  }
  return { value: raw };
}

/** Số tùy chọn; trả về NaN khi giá trị không phải số để validator báo lỗi. */
function asOptionalNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : Number.NaN;
  const raw = String(value).trim();
  if (raw === '') return null;
  return Number(raw);
}

/** Số nguyên dương bắt buộc (dùng cho các khóa ngoại danh mục). */
function asRequiredId(value: unknown): number | null {
  const parsed = asOptionalNumber(value);
  if (parsed === null || !Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

/** Ngày dạng `YYYY-MM-DD`; `valid=false` khi sai định dạng. */
function parseDate(value: unknown): { value: string | null; valid: boolean } {
  const raw = asString(value);
  if (!raw) return { value: null, valid: true };
  if (!DATE_PATTERN.test(raw)) return { value: null, valid: false };
  const parsed = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return { value: null, valid: false };
  return { value: raw, valid: true };
}

/** URL http(s) hoặc đường dẫn nội bộ `/uploads/...` (ảnh dự án). */
export function isValidUrl(value: string, allowInternalPath = false): boolean {
  if (allowInternalPath && value.startsWith('/uploads/')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Danh sách id số nguyên dương, tự loại bỏ trùng lặp. */
function asIdList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const result: number[] = [];
  for (const item of value) {
    const parsed = asOptionalNumber(item);
    if (parsed !== null && Number.isInteger(parsed) && parsed > 0 && !result.includes(parsed)) {
      result.push(parsed);
    }
  }
  return result;
}

export interface ProfileValues {
  fullName: string;
  phone: string | null;
  headline: string | null;
  bio: string | null;
  address: string | null;
  province: string | null;
  desiredPosition: string | null;
  desiredSalaryMin: number | null;
  desiredSalaryMax: number | null;
  salaryCurrency: string;
  profileVisibility: ProfileVisibility;
}

/** T04.1 — hồ sơ cá nhân: thông tin tài khoản (full_name/phone) và định hướng nghề nghiệp. */
export function validateProfileInput(input: Record<string, unknown>): ValidationResult<ProfileValues> {
  const errors: FieldErrors = {};

  const fullName = asString(input.fullName);
  if (!fullName) {
    errors.fullName = 'Vui lòng nhập họ và tên.';
  } else if (fullName.length > 150) {
    errors.fullName = 'Họ và tên không được vượt quá 150 ký tự.';
  }

  const phoneRaw = asString(input.phone);
  let phone: string | null = null;
  if (phoneRaw) {
    if (!PHONE_PATTERN.test(phoneRaw)) {
      errors.phone = 'Số điện thoại không hợp lệ.';
    } else {
      phone = phoneRaw;
    }
  }

  const headline = asOptionalString(input.headline, 255, 'Tiêu đề hồ sơ');
  if (headline.error) errors.headline = headline.error;
  const bio = asOptionalString(input.bio, 2000, 'Giới thiệu bản thân');
  if (bio.error) errors.bio = bio.error;
  const address = asOptionalString(input.address, 500, 'Địa chỉ');
  if (address.error) errors.address = address.error;
  const province = asOptionalString(input.province, 100, 'Tỉnh/Thành phố');
  if (province.error) errors.province = province.error;
  const desiredPosition = asOptionalString(input.desiredPosition, 255, 'Vị trí mong muốn');
  if (desiredPosition.error) errors.desiredPosition = desiredPosition.error;

  const desiredSalaryMin = asOptionalNumber(input.desiredSalaryMin);
  const desiredSalaryMax = asOptionalNumber(input.desiredSalaryMax);

  if (desiredSalaryMin !== null && (Number.isNaN(desiredSalaryMin) || desiredSalaryMin < 0)) {
    errors.desiredSalaryMin = 'Mức lương tối thiểu phải là số không âm.';
  }
  if (desiredSalaryMax !== null && (Number.isNaN(desiredSalaryMax) || desiredSalaryMax < 0)) {
    errors.desiredSalaryMax = 'Mức lương tối đa phải là số không âm.';
  }
  if (
    !errors.desiredSalaryMin &&
    !errors.desiredSalaryMax &&
    desiredSalaryMin !== null &&
    desiredSalaryMax !== null &&
    desiredSalaryMin > desiredSalaryMax
  ) {
    errors.desiredSalaryMax = 'Mức lương tối đa phải lớn hơn hoặc bằng mức lương tối thiểu.';
  }

  const salaryCurrency = (asString(input.salaryCurrency) || 'VND').toUpperCase();
  if (!CURRENCY_PATTERN.test(salaryCurrency)) {
    errors.salaryCurrency = 'Đơn vị tiền tệ phải gồm 3 ký tự (ví dụ: VND).';
  }

  const visibilityRaw = asString(input.profileVisibility).toUpperCase();
  if (!PROFILE_VISIBILITIES.includes(visibilityRaw as ProfileVisibility)) {
    errors.profileVisibility = 'Chế độ hiển thị hồ sơ không hợp lệ.';
  }

  return {
    values: {
      fullName,
      phone,
      headline: headline.value,
      bio: bio.value,
      address: address.value,
      province: province.value,
      desiredPosition: desiredPosition.value,
      desiredSalaryMin,
      desiredSalaryMax,
      salaryCurrency,
      profileVisibility: (visibilityRaw as ProfileVisibility) || 'EMPLOYERS',
    },
    errors,
  };
}

export interface EducationValues {
  universityId: number;
  majorId: number;
  degree: string | null;
  studyYear: number | null;
  startYear: number;
  endYear: number | null;
  isCurrent: boolean;
  description: string | null;
}

/** T04.2 — quá trình học vấn: một hồ sơ có thể có nhiều mục học vấn. */
export function validateEducationInput(input: Record<string, unknown>): ValidationResult<EducationValues> {
  const errors: FieldErrors = {};

  const universityId = asRequiredId(input.universityId);
  if (universityId === null) errors.universityId = 'Vui lòng chọn trường học.';

  const majorId = asRequiredId(input.majorId);
  if (majorId === null) errors.majorId = 'Vui lòng chọn ngành học.';

  const degree = asOptionalString(input.degree, 100, 'Bằng cấp');
  if (degree.error) errors.degree = degree.error;

  const studyYear = asOptionalNumber(input.studyYear);
  if (studyYear !== null && (!Number.isInteger(studyYear) || studyYear < 1 || studyYear > 10)) {
    errors.studyYear = 'Năm học hiện tại phải là số nguyên từ 1 đến 10.';
  }

  const startYearRaw = asOptionalNumber(input.startYear);
  const startYearValid = startYearRaw !== null && Number.isInteger(startYearRaw);
  if (!startYearValid) {
    errors.startYear = 'Vui lòng nhập năm bắt đầu.';
  } else if (startYearRaw < 1950 || startYearRaw > CURRENT_YEAR + 10) {
    errors.startYear = 'Năm bắt đầu không hợp lệ.';
  }

  const isCurrent = input.isCurrent === true || input.isCurrent === 'true';
  let endYear = asOptionalNumber(input.endYear);
  if (endYear !== null && !Number.isInteger(endYear)) {
    errors.endYear = 'Năm kết thúc không hợp lệ.';
    endYear = null;
  }

  if (isCurrent) {
    // Đang học: không có năm kết thúc.
    endYear = null;
  } else if (endYear === null && !errors.endYear) {
    errors.endYear = 'Vui lòng nhập năm kết thúc hoặc đánh dấu đang theo học.';
  } else if (endYear !== null && startYearValid && endYear < startYearRaw) {
    errors.endYear = 'Năm kết thúc phải lớn hơn hoặc bằng năm bắt đầu.';
  }

  const description = asOptionalString(input.description, 2000, 'Mô tả');
  if (description.error) errors.description = description.error;

  return {
    values: {
      universityId: universityId ?? 0,
      majorId: majorId ?? 0,
      degree: degree.value,
      studyYear,
      startYear: startYearValid ? (startYearRaw as number) : 0,
      endYear,
      isCurrent,
      description: description.value,
    },
    errors,
  };
}

/* -------------------------------------------------------------------------- */
/* Kỹ năng, Kinh nghiệm, Dự án & Hình thức làm việc (T05)                     */
/* -------------------------------------------------------------------------- */

export interface StudentSkillValues {
  skillId: number;
  proficiency: Proficiency;
  yearsExperience: number;
}

/** T05.1 — kỹ năng của sinh viên: chống trùng ở tầng Service. */
export function validateStudentSkillInput(
  input: Record<string, unknown>,
): ValidationResult<StudentSkillValues> {
  const errors: FieldErrors = {};

  const skillId = asRequiredId(input.skillId);
  if (skillId === null) errors.skillId = 'Vui lòng chọn kỹ năng.';

  const proficiencyRaw = asString(input.proficiency).toUpperCase();
  if (!PROFICIENCIES.includes(proficiencyRaw as Proficiency)) {
    errors.proficiency = 'Trình độ kỹ năng không hợp lệ.';
  }

  const yearsExperienceRaw = asOptionalNumber(input.yearsExperience);
  const yearsExperience = yearsExperienceRaw ?? 0;
  if (Number.isNaN(yearsExperience) || yearsExperience < 0 || yearsExperience > 60) {
    errors.yearsExperience = 'Số năm kinh nghiệm phải là số từ 0 đến 60.';
  }

  return {
    values: {
      skillId: skillId ?? 0,
      proficiency: (proficiencyRaw as Proficiency) || 'BEGINNER',
      yearsExperience: Number.isNaN(yearsExperience) ? 0 : yearsExperience,
    },
    errors,
  };
}

export interface ExperienceValues {
  companyName: string;
  position: string;
  employmentType: ExperienceEmploymentType;
  description: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

/** T05.2 — kinh nghiệm làm việc: end_date ≥ start_date, is_current loại trừ end_date. */
export function validateExperienceInput(
  input: Record<string, unknown>,
): ValidationResult<ExperienceValues> {
  const errors: FieldErrors = {};

  const companyName = asString(input.companyName);
  if (!companyName) {
    errors.companyName = 'Vui lòng nhập tên công ty.';
  } else if (companyName.length > 255) {
    errors.companyName = 'Tên công ty không được vượt quá 255 ký tự.';
  }

  const position = asString(input.position);
  if (!position) {
    errors.position = 'Vui lòng nhập vị trí công việc.';
  } else if (position.length > 255) {
    errors.position = 'Vị trí công việc không được vượt quá 255 ký tự.';
  }

  const employmentTypeRaw = asString(input.employmentType).toUpperCase();
  if (!EXPERIENCE_EMPLOYMENT_TYPES.includes(employmentTypeRaw as ExperienceEmploymentType)) {
    errors.employmentType = 'Hình thức làm việc không hợp lệ.';
  }

  const description = asOptionalString(input.description, 2000, 'Mô tả');
  if (description.error) errors.description = description.error;

  const startDate = parseDate(input.startDate);
  if (!startDate.value) {
    errors.startDate = startDate.valid ? 'Vui lòng nhập ngày bắt đầu.' : 'Ngày bắt đầu không hợp lệ.';
  }

  const isCurrent = input.isCurrent === true || input.isCurrent === 'true';
  const endDate = parseDate(input.endDate);

  if (isCurrent) {
    // Đang làm việc: không có ngày kết thúc.
  } else if (!endDate.valid) {
    errors.endDate = 'Ngày kết thúc không hợp lệ.';
  } else if (!endDate.value) {
    errors.endDate = 'Vui lòng nhập ngày kết thúc hoặc đánh dấu đang làm việc.';
  } else if (startDate.value && endDate.value < startDate.value) {
    errors.endDate = 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.';
  }

  return {
    values: {
      companyName,
      position,
      employmentType: (employmentTypeRaw as ExperienceEmploymentType) || 'INTERNSHIP',
      description: description.value,
      startDate: startDate.value ?? '',
      endDate: isCurrent ? null : endDate.value,
      isCurrent,
    },
    errors,
  };
}

export interface ProjectValues {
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
}

/** T05.3 — dự án & portfolio: kiểm tra URL và liên kết nhiều kỹ năng. */
export function validateProjectInput(input: Record<string, unknown>): ValidationResult<ProjectValues> {
  const errors: FieldErrors = {};

  const name = asString(input.name);
  if (!name) {
    errors.name = 'Vui lòng nhập tên dự án.';
  } else if (name.length > 255) {
    errors.name = 'Tên dự án không được vượt quá 255 ký tự.';
  }

  const description = asOptionalString(input.description, 2000, 'Mô tả');
  if (description.error) errors.description = description.error;

  const role = asOptionalString(input.role, 150, 'Vai trò');
  if (role.error) errors.role = role.error;

  const githubUrl = asOptionalString(input.githubUrl, 500, 'Liên kết GitHub');
  if (githubUrl.error) errors.githubUrl = githubUrl.error;
  else if (githubUrl.value && !isValidUrl(githubUrl.value)) {
    errors.githubUrl = 'Liên kết GitHub không hợp lệ.';
  }

  const demoUrl = asOptionalString(input.demoUrl, 500, 'Liên kết demo');
  if (demoUrl.error) errors.demoUrl = demoUrl.error;
  else if (demoUrl.value && !isValidUrl(demoUrl.value)) {
    errors.demoUrl = 'Liên kết demo không hợp lệ.';
  }

  const imageUrl = asOptionalString(input.imageUrl, 500, 'Ảnh dự án');
  if (imageUrl.error) errors.imageUrl = imageUrl.error;
  else if (imageUrl.value && !isValidUrl(imageUrl.value, true)) {
    errors.imageUrl = 'Ảnh dự án không hợp lệ.';
  }

  const startDate = parseDate(input.startDate);
  if (!startDate.valid) errors.startDate = 'Ngày bắt đầu không hợp lệ.';
  const endDate = parseDate(input.endDate);
  if (!endDate.valid) errors.endDate = 'Ngày kết thúc không hợp lệ.';
  if (startDate.value && endDate.value && endDate.value < startDate.value) {
    errors.endDate = 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.';
  }

  const isFeatured = input.isFeatured === true || input.isFeatured === 'true';

  return {
    values: {
      name,
      description: description.value,
      role: role.value,
      githubUrl: githubUrl.value,
      demoUrl: demoUrl.value,
      imageUrl: imageUrl.value,
      startDate: startDate.value,
      endDate: endDate.value,
      isFeatured,
      skillIds: asIdList(input.skillIds),
    },
    errors,
  };
}

export interface WorkPreferenceValues {
  workModes: WorkMode[];
}

/** T05.4 — hình thức làm việc mong muốn: cho phép nhiều lựa chọn, không trùng. */
export function validateWorkPreferenceInput(
  input: Record<string, unknown>,
): ValidationResult<WorkPreferenceValues> {
  const errors: FieldErrors = {};
  const rawList = Array.isArray(input.workModes) ? input.workModes : [];
  const workModes: WorkMode[] = [];

  for (const item of rawList) {
    const mode = asString(item).toUpperCase();
    if (!WORK_MODES.includes(mode as WorkMode)) {
      errors.workModes = 'Hình thức làm việc không hợp lệ.';
      continue;
    }
    if (!workModes.includes(mode as WorkMode)) {
      workModes.push(mode as WorkMode);
    }
  }

  return { values: { workModes }, errors };
}

/** Một hình thức làm việc đơn lẻ (dùng cho POST/DELETE). */
export function validateWorkModeInput(input: Record<string, unknown>): ValidationResult<{ workMode: WorkMode }> {
  const errors: FieldErrors = {};
  const mode = asString(input.workMode).toUpperCase();

  if (!WORK_MODES.includes(mode as WorkMode)) {
    errors.workMode = 'Hình thức làm việc không hợp lệ.';
  }

  return { values: { workMode: (mode as WorkMode) || 'ONSITE' }, errors };
}

/* -------------------------------------------------------------------------- */
/* CV Builder, tải lên & xác nhận (T06 — UC05/UC06)                           */
/* -------------------------------------------------------------------------- */

/** Chuỗi tùy chọn không giới hạn cứng (dùng cho snapshot nội dung CV). */
function asNullableText(value: unknown, maxLength: number): string | null {
  const raw = asString(value);
  if (!raw) return null;
  return raw.length > maxLength ? raw.slice(0, maxLength) : raw;
}

/** Mảng chuỗi đã cắt khoảng trắng, bỏ rỗng và loại trùng. */
function asTextList(value: unknown, maxLength: number, maxItems = 60): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const item of value) {
    const raw = asString(item).slice(0, maxLength);
    if (raw && !result.includes(raw)) result.push(raw);
    if (result.length >= maxItems) break;
  }
  return result;
}

/** Chuẩn hóa nội dung CV do Builder gửi lên (dữ liệu snapshot, không cần chặt chẽ). */
export function normalizeResumeContent(input: unknown): ResumeContentDto {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;

  const educations = Array.isArray(source.educations) ? source.educations : [];
  const experiences = Array.isArray(source.experiences) ? source.experiences : [];
  const projects = Array.isArray(source.projects) ? source.projects : [];

  const templateRaw = asString(source.template).toUpperCase();
  const template = RESUME_TEMPLATES.includes(templateRaw as ResumeTemplate)
    ? (templateRaw as ResumeTemplate)
    : 'CLASSIC';

  return {
    template,
    fullName: asString(source.fullName).slice(0, 150),
    headline: asNullableText(source.headline, 255),
    email: asString(source.email).slice(0, 191),
    phone: asNullableText(source.phone, 20),
    address: asNullableText(source.address, 500),
    summary: asNullableText(source.summary, 2000),
    skills: asTextList(source.skills, 150),
    educations: educations.slice(0, 30).map((item) => {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        school: asString(entry.school).slice(0, 255),
        major: asString(entry.major).slice(0, 255),
        degree: asNullableText(entry.degree, 100),
        period: asString(entry.period).slice(0, 50),
      };
    }),
    experiences: experiences.slice(0, 30).map((item) => {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        company: asString(entry.company).slice(0, 255),
        position: asString(entry.position).slice(0, 255),
        period: asString(entry.period).slice(0, 50),
        description: asNullableText(entry.description, 2000),
      };
    }),
    projects: projects.slice(0, 30).map((item) => {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        name: asString(entry.name).slice(0, 255),
        role: asNullableText(entry.role, 150),
        description: asNullableText(entry.description, 2000),
      };
    }),
  };
}

export interface ResumeValues {
  title: string;
  content: ResumeContentDto;
  isDefault: boolean;
}

/** T06.1 — CV Builder: tiêu đề bắt buộc; phần nội dung được chuẩn hóa an toàn. */
export function validateResumeInput(input: Record<string, unknown>): ValidationResult<ResumeValues> {
  const errors: FieldErrors = {};

  const title = asString(input.title);
  if (!title) {
    errors.title = 'Vui lòng nhập tên CV.';
  } else if (title.length > 255) {
    errors.title = 'Tên CV không được vượt quá 255 ký tự.';
  }

  return {
    values: {
      title,
      content: normalizeResumeContent(input.content),
      isDefault: input.isDefault === true || input.isDefault === 'true',
    },
    errors,
  };
}

/** T06.3 — chuẩn hóa dữ liệu trích xuất (đã chỉnh sửa) trước khi ghi vào hồ sơ. */
export function normalizeExtractedData(input: unknown): ResumeExtractedData {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;

  const toYear = (value: unknown): number | null => {
    const parsed = asOptionalNumber(value);
    if (parsed === null || !Number.isInteger(parsed) || parsed < 1900 || parsed > CURRENT_YEAR + 10) return null;
    return parsed;
  };

  const educations = Array.isArray(source.educations) ? source.educations : [];
  const skills = Array.isArray(source.skills) ? source.skills : [];
  const experiences = Array.isArray(source.experiences) ? source.experiences : [];
  const projects = Array.isArray(source.projects) ? source.projects : [];

  return {
    fullName: asNullableText(source.fullName, 150),
    email: asNullableText(source.email, 191),
    phone: asNullableText(source.phone, 20),
    summary: asNullableText(source.summary, 2000),
    educations: educations.slice(0, 30).map((item) => {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const startYear = toYear(entry.startYear);
      const endYear = toYear(entry.endYear);
      const isCurrent = entry.isCurrent === true || entry.isCurrent === 'true';
      return {
        school: asString(entry.school).slice(0, 255),
        major: asString(entry.major).slice(0, 255),
        degree: asNullableText(entry.degree, 100),
        startYear,
        endYear: isCurrent ? null : endYear,
        isCurrent,
      };
    }),
    skills: skills
      .slice(0, 60)
      .map((item) => {
        const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const name = typeof item === 'string' ? asString(item) : asString(entry.name);
        return { name: name.slice(0, 150) };
      })
      .filter((skill) => skill.name.length > 0),
    experiences: experiences.slice(0, 30).map((item) => {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const startDate = parseDate(entry.startDate);
      const endDate = parseDate(entry.endDate);
      const isCurrent = entry.isCurrent === true || entry.isCurrent === 'true';
      return {
        companyName: asString(entry.companyName).slice(0, 255),
        position: asString(entry.position).slice(0, 255),
        startDate: startDate.value,
        endDate: isCurrent ? null : endDate.value,
        isCurrent,
        description: asNullableText(entry.description, 2000),
      };
    }),
    projects: projects.slice(0, 30).map((item) => {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        name: asString(entry.name).slice(0, 255),
        role: asNullableText(entry.role, 150),
        description: asNullableText(entry.description, 2000),
      };
    }),
  };
}

export interface ResumeConfirmValues {
  confirmedData: ResumeExtractedData;
}

/** T06.3 — xác nhận dữ liệu trích xuất: cần đối tượng `confirmedData`. */
export function validateResumeConfirmInput(
  input: Record<string, unknown>,
): ValidationResult<ResumeConfirmValues> {
  const errors: FieldErrors = {};
  if (!input.confirmedData || typeof input.confirmedData !== 'object') {
    errors.confirmedData = 'Thiếu dữ liệu xác nhận.';
  }

  return { values: { confirmedData: normalizeExtractedData(input.confirmedData) }, errors };
}

/* -------------------------------------------------------------------------- */
/* Hồ sơ doanh nghiệp (T07 — UC07)                                            */
/* -------------------------------------------------------------------------- */

/** Tạo slug từ tên doanh nghiệp (chữ thường, gạch nối, bỏ dấu tiếng Việt). */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 255);
}

export interface CompanyValues {
  industryId: number;
  name: string;
  slug: string;
  taxCode: string | null;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  province: string | null;
}

/** T07.1 — hồ sơ doanh nghiệp: name/industry bắt buộc; slug tự sinh nếu bỏ trống. */
export function validateCompanyInput(input: Record<string, unknown>): ValidationResult<CompanyValues> {
  const errors: FieldErrors = {};

  const name = asString(input.name);
  if (!name) {
    errors.name = 'Vui lòng nhập tên doanh nghiệp.';
  } else if (name.length > 255) {
    errors.name = 'Tên doanh nghiệp không được vượt quá 255 ký tự.';
  }

  const industryId = asRequiredId(input.industryId);
  if (industryId === null) errors.industryId = 'Vui lòng chọn lĩnh vực hoạt động.';

  let slug = asString(input.slug).toLowerCase();
  if (slug) {
    if (slug.length > 255) {
      errors.slug = 'Định danh (slug) không được vượt quá 255 ký tự.';
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      errors.slug = 'Định danh chỉ gồm chữ thường, số và dấu gạch nối.';
    }
  } else {
    slug = slugify(name);
    if (!slug) errors.slug = 'Vui lòng nhập định danh (slug) cho doanh nghiệp.';
  }

  const taxCode = asOptionalString(input.taxCode, 50, 'Mã số thuế');
  if (taxCode.error) errors.taxCode = taxCode.error;

  const description = asOptionalString(input.description, 5000, 'Mô tả');
  if (description.error) errors.description = description.error;

  const website = asOptionalString(input.website, 500, 'Website');
  if (website.error) errors.website = website.error;
  else if (website.value && !isValidUrl(website.value)) errors.website = 'Website không hợp lệ.';

  const logoUrl = asOptionalString(input.logoUrl, 500, 'Logo');
  if (logoUrl.error) errors.logoUrl = logoUrl.error;
  else if (logoUrl.value && !isValidUrl(logoUrl.value, true)) errors.logoUrl = 'Logo không hợp lệ.';

  const emailRaw = asString(input.email).toLowerCase();
  let email: string | null = null;
  if (emailRaw) {
    if (!isValidEmail(emailRaw)) errors.email = 'Email không hợp lệ.';
    else email = emailRaw;
  }

  const phoneRaw = asString(input.phone);
  let phone: string | null = null;
  if (phoneRaw) {
    if (!PHONE_PATTERN.test(phoneRaw)) errors.phone = 'Số điện thoại không hợp lệ.';
    else phone = phoneRaw;
  }

  const address = asOptionalString(input.address, 500, 'Địa chỉ');
  if (address.error) errors.address = address.error;

  const province = asOptionalString(input.province, 100, 'Tỉnh/Thành phố');
  if (province.error) errors.province = province.error;

  return {
    values: {
      industryId: industryId ?? 0,
      name,
      slug,
      taxCode: taxCode.value,
      description: description.value,
      website: website.value,
      logoUrl: logoUrl.value,
      email,
      phone,
      address: address.value,
      province: province.value,
    },
    errors,
  };
}

/* -------------------------------------------------------------------------- */
/* Tin tuyển dụng (T08 — UC08) & truy vấn tìm kiếm (T09 — UC09)               */
/* -------------------------------------------------------------------------- */

export interface JobSkillValues {
  skillId: number;
  requirementType: JobSkillRequirement;
  minProficiency: Proficiency | null;
}

export interface JobMajorValues {
  majorId: number;
  relevance: JobMajorRelevance;
}

export interface JobValues {
  title: string;
  slug: string;
  description: string;
  requirements: string | null;
  benefits: string | null;
  industryId: number;
  employmentType: JobEmploymentType;
  jobLevel: JobLevel;
  workMode: WorkMode;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  isSalaryNegotiable: boolean;
  quantity: number;
  location: string | null;
  province: string | null;
  deadline: string;
  skills: JobSkillValues[];
  majors: JobMajorValues[];
}

/** Ngày hôm nay theo giờ địa phương (dùng để kiểm tra hạn ứng tuyển không ở quá khứ). */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * T08.1 — dữ liệu tin tuyển dụng: bắt buộc đủ trường chính, deadline hợp lệ,
 * salary_min ≤ salary_max, chuẩn hóa danh sách kỹ năng (`job_skills`) và ngành
 * học phù hợp (`job_majors`). slug tự sinh từ tiêu đề nếu bỏ trống.
 */
export function validateJobInput(input: Record<string, unknown>): ValidationResult<JobValues> {
  const errors: FieldErrors = {};

  const title = asString(input.title);
  if (!title) {
    errors.title = 'Vui lòng nhập tiêu đề tin tuyển dụng.';
  } else if (title.length > 255) {
    errors.title = 'Tiêu đề không được vượt quá 255 ký tự.';
  }

  let slug = asString(input.slug).toLowerCase();
  if (slug) {
    if (slug.length > 255) {
      errors.slug = 'Định danh (slug) không được vượt quá 255 ký tự.';
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      errors.slug = 'Định danh chỉ gồm chữ thường, số và dấu gạch nối.';
    }
  } else {
    slug = slugify(title);
    if (!slug) errors.slug = 'Vui lòng nhập định danh (slug) cho tin tuyển dụng.';
  }

  const description = asString(input.description);
  if (!description) {
    errors.description = 'Vui lòng nhập mô tả công việc.';
  } else if (description.length > 20000) {
    errors.description = 'Mô tả công việc không được vượt quá 20.000 ký tự.';
  }

  const requirements = asOptionalString(input.requirements, 20000, 'Yêu cầu ứng viên');
  if (requirements.error) errors.requirements = requirements.error;

  const benefits = asOptionalString(input.benefits, 20000, 'Quyền lợi');
  if (benefits.error) errors.benefits = benefits.error;

  const industryId = asRequiredId(input.industryId);
  if (industryId === null) errors.industryId = 'Vui lòng chọn lĩnh vực hoạt động.';

  const employmentTypeRaw = asString(input.employmentType).toUpperCase();
  if (!JOB_EMPLOYMENT_TYPES.includes(employmentTypeRaw as JobEmploymentType)) {
    errors.employmentType = 'Hình thức làm việc không hợp lệ.';
  }

  const jobLevelRaw = asString(input.jobLevel).toUpperCase();
  if (!JOB_LEVELS.includes(jobLevelRaw as JobLevel)) {
    errors.jobLevel = 'Cấp bậc không hợp lệ.';
  }

  const workModeRaw = asString(input.workMode).toUpperCase();
  if (!WORK_MODES.includes(workModeRaw as WorkMode)) {
    errors.workMode = 'Hình thức làm việc (tại chỗ/từ xa) không hợp lệ.';
  }

  const salaryMin = asOptionalNumber(input.salaryMin);
  const salaryMax = asOptionalNumber(input.salaryMax);
  if (salaryMin !== null && (Number.isNaN(salaryMin) || salaryMin < 0)) {
    errors.salaryMin = 'Mức lương tối thiểu phải là số không âm.';
  }
  if (salaryMax !== null && (Number.isNaN(salaryMax) || salaryMax < 0)) {
    errors.salaryMax = 'Mức lương tối đa phải là số không âm.';
  }
  if (
    !errors.salaryMin &&
    !errors.salaryMax &&
    salaryMin !== null &&
    salaryMax !== null &&
    salaryMin > salaryMax
  ) {
    errors.salaryMax = 'Mức lương tối đa phải lớn hơn hoặc bằng mức lương tối thiểu.';
  }

  const salaryCurrency = (asString(input.salaryCurrency) || 'VND').toUpperCase();
  if (!CURRENCY_PATTERN.test(salaryCurrency)) {
    errors.salaryCurrency = 'Đơn vị tiền tệ phải gồm 3 ký tự (ví dụ: VND).';
  }

  const quantityRaw = asOptionalNumber(input.quantity);
  const quantity = quantityRaw ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) {
    errors.quantity = 'Số lượng tuyển phải là số nguyên từ 1 đến 9999.';
  }

  const location = asOptionalString(input.location, 500, 'Địa điểm làm việc');
  if (location.error) errors.location = location.error;

  const province = asOptionalString(input.province, 100, 'Tỉnh/Thành phố');
  if (province.error) errors.province = province.error;

  const deadline = parseDate(input.deadline);
  if (!deadline.value) {
    errors.deadline = deadline.valid ? 'Vui lòng nhập hạn ứng tuyển.' : 'Hạn ứng tuyển không hợp lệ.';
  } else if (deadline.value < todayIsoDate()) {
    errors.deadline = 'Hạn ứng tuyển không được ở quá khứ.';
  }

  // job_skills: mỗi kỹ năng chỉ xuất hiện một lần, kèm yêu cầu & trình độ tối thiểu.
  const skills: JobSkillValues[] = [];
  if (Array.isArray(input.skills)) {
    for (const item of input.skills) {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const skillId = asRequiredId(entry.skillId);
      if (skillId === null) {
        errors.skills = 'Có kỹ năng không hợp lệ trong danh sách yêu cầu.';
        continue;
      }
      if (skills.some((skill) => skill.skillId === skillId)) continue;

      const requirementRaw = asString(entry.requirementType).toUpperCase();
      const proficiencyRaw = asString(entry.minProficiency).toUpperCase();
      skills.push({
        skillId,
        requirementType: JOB_SKILL_REQUIREMENTS.includes(requirementRaw as JobSkillRequirement)
          ? (requirementRaw as JobSkillRequirement)
          : 'REQUIRED',
        minProficiency: PROFICIENCIES.includes(proficiencyRaw as Proficiency)
          ? (proficiencyRaw as Proficiency)
          : null,
      });
    }
  }

  // job_majors: ngành học phù hợp, mỗi ngành một mức liên quan.
  const majors: JobMajorValues[] = [];
  if (Array.isArray(input.majors)) {
    for (const item of input.majors) {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const majorId = asRequiredId(entry.majorId);
      if (majorId === null) {
        errors.majors = 'Có ngành học không hợp lệ trong danh sách ngành phù hợp.';
        continue;
      }
      if (majors.some((major) => major.majorId === majorId)) continue;

      const relevanceRaw = asString(entry.relevance).toUpperCase();
      majors.push({
        majorId,
        relevance: JOB_MAJOR_RELEVANCES.includes(relevanceRaw as JobMajorRelevance)
          ? (relevanceRaw as JobMajorRelevance)
          : 'RELATED',
      });
    }
  }

  return {
    values: {
      title,
      slug,
      description,
      requirements: requirements.value,
      benefits: benefits.value,
      industryId: industryId ?? 0,
      employmentType: (employmentTypeRaw as JobEmploymentType) || 'FULL_TIME',
      jobLevel: (jobLevelRaw as JobLevel) || 'FRESHER',
      workMode: (workModeRaw as WorkMode) || 'ONSITE',
      salaryMin: salaryMin !== null && Number.isNaN(salaryMin) ? null : salaryMin,
      salaryMax: salaryMax !== null && Number.isNaN(salaryMax) ? null : salaryMax,
      salaryCurrency,
      isSalaryNegotiable: input.isSalaryNegotiable === true || input.isSalaryNegotiable === 'true',
      quantity: Number.isInteger(quantity) && quantity >= 1 && quantity <= 9999 ? quantity : 1,
      location: location.value,
      province: province.value,
      deadline: deadline.value ?? '',
      skills,
      majors,
    },
    errors,
  };
}

/** Bộ lọc danh sách tin: bỏ qua giá trị không hợp lệ thay vì báo lỗi (truy vấn chỉ đọc). */
export function validateJobListQuery(searchParams: URLSearchParams): JobListQuery {
  const query: JobListQuery = { page: 1, pageSize: 12 };

  const keyword = asString(searchParams.get('keyword'));
  if (keyword) query.keyword = keyword.slice(0, 150);

  const industryId = asRequiredId(searchParams.get('industryId'));
  if (industryId !== null) query.industryId = industryId;

  const province = asString(searchParams.get('province'));
  if (province) query.province = province.slice(0, 100);

  const employmentType = asString(searchParams.get('employmentType')).toUpperCase();
  if (JOB_EMPLOYMENT_TYPES.includes(employmentType as JobEmploymentType)) {
    query.employmentType = employmentType as JobEmploymentType;
  }

  const jobLevel = asString(searchParams.get('jobLevel')).toUpperCase();
  if (JOB_LEVELS.includes(jobLevel as JobLevel)) query.jobLevel = jobLevel as JobLevel;

  const workMode = asString(searchParams.get('workMode')).toUpperCase();
  if (WORK_MODES.includes(workMode as WorkMode)) query.workMode = workMode as WorkMode;

  const status = asString(searchParams.get('status')).toUpperCase();
  if (JOB_STATUSES.includes(status as JobStatus)) query.status = status as JobStatus;

  const salaryMin = asOptionalNumber(searchParams.get('salaryMin'));
  if (salaryMin !== null && Number.isFinite(salaryMin) && salaryMin >= 0) query.salaryMin = salaryMin;

  const salaryMax = asOptionalNumber(searchParams.get('salaryMax'));
  if (salaryMax !== null && Number.isFinite(salaryMax) && salaryMax >= 0) query.salaryMax = salaryMax;

  const skillIds = asIdList(searchParams.getAll('skillIds').flatMap((value) => value.split(',')));
  if (skillIds.length > 0) query.skillIds = skillIds.slice(0, 20);

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

/* -------------------------------------------------------------------------- */
/* T10 — Tìm kiếm & lọc sinh viên (Nhà tuyển dụng)                            */
/* -------------------------------------------------------------------------- */

/** Bộ lọc danh sách ứng viên: bỏ qua giá trị không hợp lệ (truy vấn chỉ đọc). */
export function validateCandidateListQuery(searchParams: URLSearchParams): CandidateListQuery {
  const query: CandidateListQuery = { page: 1, pageSize: 12 };

  const keyword = asString(searchParams.get('keyword'));
  if (keyword) query.keyword = keyword.slice(0, 150);

  const universityId = asRequiredId(searchParams.get('universityId'));
  if (universityId !== null) query.universityId = universityId;

  const majorId = asRequiredId(searchParams.get('majorId'));
  if (majorId !== null) query.majorId = majorId;

  const studyYear = asOptionalNumber(searchParams.get('studyYear'));
  if (studyYear !== null && Number.isInteger(studyYear) && studyYear > 0 && studyYear <= 10) {
    query.studyYear = studyYear;
  }

  const workMode = asString(searchParams.get('workMode')).toUpperCase();
  if (WORK_MODES.includes(workMode as WorkMode)) query.workMode = workMode as WorkMode;

  const experience = asString(searchParams.get('hasExperience')).toLowerCase();
  if (experience === 'true' || experience === '1') query.hasExperience = true;

  const skillIds = asIdList(searchParams.getAll('skillIds').flatMap((value) => value.split(',')));
  if (skillIds.length > 0) query.skillIds = skillIds.slice(0, 20);

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

/* -------------------------------------------------------------------------- */
/* T11 — Matching Engine (tính lại kết quả)                                    */
/* -------------------------------------------------------------------------- */

export interface MatchingRecalculateValues {
  scope: MatchingRecalculateScope;
  studentId: number | null;
  jobId: number | null;
}

/**
 * T11.2 — dữ liệu yêu cầu tính lại Matching: phạm vi hợp lệ và id tương ứng
 * (PAIR cần cả hai; STUDENT chỉ cần studentId; JOB chỉ cần jobId; ALL không cần).
 */
export function validateMatchingRecalculateInput(
  input: Record<string, unknown>,
): ValidationResult<MatchingRecalculateValues> {
  const errors: FieldErrors = {};

  const scopeRaw = asString(input.scope).toUpperCase();
  const scope = MATCHING_RECALCULATE_SCOPES.includes(scopeRaw as MatchingRecalculateScope)
    ? (scopeRaw as MatchingRecalculateScope)
    : null;
  if (!scope) errors.scope = 'Phạm vi tính lại không hợp lệ.';

  const studentId = input.studentId === undefined ? null : asRequiredId(input.studentId);
  const jobId = input.jobId === undefined ? null : asRequiredId(input.jobId);

  if (scope === 'PAIR') {
    if (studentId === null) errors.studentId = 'Vui lòng chọn sinh viên để tính lại cặp Matching.';
    if (jobId === null) errors.jobId = 'Vui lòng chọn tin tuyển dụng để tính lại cặp Matching.';
  } else if (scope === 'STUDENT' && studentId === null) {
    errors.studentId = 'Vui lòng chọn sinh viên để tính lại.';
  } else if (scope === 'JOB' && jobId === null) {
    errors.jobId = 'Vui lòng chọn tin tuyển dụng để tính lại.';
  }

  return { values: { scope: scope ?? 'ALL', studentId, jobId }, errors };
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

/* -------------------------------------------------------------------------- */
/* T12/T13 — Bộ lọc danh sách gợi ý (gợi ý việc làm / gợi ý ứng viên)         */
/* -------------------------------------------------------------------------- */

/** Bộ lọc danh sách gợi ý: bỏ qua giá trị không hợp lệ (truy vấn chỉ đọc). */
export function validateMatchingSuggestionQuery(searchParams: URLSearchParams): MatchingSuggestionQuery {
  const query: MatchingSuggestionQuery = { page: 1, pageSize: 9 };

  const level = asString(searchParams.get('level')).toUpperCase();
  if (MATCHING_LEVELS.includes(level as MatchingLevel)) query.level = level as MatchingLevel;

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

/** Bộ lọc danh sách ứng viên gợi ý: kèm `jobId` bắt buộc (kiểm tra ở tầng Service). */
export interface MatchingCandidateSuggestionValues extends MatchingSuggestionQuery {
  jobId: number | null;
}

export function validateMatchingCandidateSuggestionQuery(
  searchParams: URLSearchParams,
): MatchingCandidateSuggestionValues {
  return { ...validateMatchingSuggestionQuery(searchParams), jobId: asRequiredId(searchParams.get('jobId')) };
}

/* -------------------------------------------------------------------------- */
/* T14 — Ứng tuyển & quản lý trạng thái ứng tuyển (UC14/UC15)                 */
/* -------------------------------------------------------------------------- */

export interface ApplicationValues {
  jobId: number | null;
  resumeId: number | null;
  coverLetter: string | null;
}

/** T14.1 — dữ liệu ứng tuyển: bắt buộc chọn tin; CV tùy chọn (mặc định dùng CV chính). */
export function validateApplicationInput(input: Record<string, unknown>): ValidationResult<ApplicationValues> {
  const errors: FieldErrors = {};

  const jobId = asRequiredId(input.jobId);
  if (jobId === null) errors.jobId = 'Vui lòng chọn tin tuyển dụng để ứng tuyển.';

  const resumeProvided = input.resumeId !== undefined && input.resumeId !== null && input.resumeId !== '';
  const resumeId = resumeProvided ? asRequiredId(input.resumeId) : null;
  if (resumeProvided && resumeId === null) {
    errors.resumeId = 'CV không hợp lệ.';
  }

  const coverLetter = asOptionalString(input.coverLetter, 5000, 'Thư giới thiệu');
  if (coverLetter.error) errors.coverLetter = coverLetter.error;

  return { values: { jobId, resumeId, coverLetter: coverLetter.value }, errors };
}

export interface ApplicationStatusValues {
  status: EmployerApplicationStatus;
  note: string | null;
}

/** T14.3 — nhà tuyển dụng chuyển trạng thái đơn sang một trong các trạng thái xử lý hợp lệ. */
export function validateApplicationStatusInput(
  input: Record<string, unknown>,
): ValidationResult<ApplicationStatusValues> {
  const errors: FieldErrors = {};

  const statusRaw = asString(input.status).toUpperCase();
  if (!EMPLOYER_APPLICATION_STATUSES.includes(statusRaw as EmployerApplicationStatus)) {
    errors.status = 'Trạng thái đơn ứng tuyển không hợp lệ.';
  }

  const note = asOptionalString(input.note, 1000, 'Ghi chú');
  if (note.error) errors.note = note.error;

  return {
    values: { status: (statusRaw as EmployerApplicationStatus) || 'REVIEWING', note: note.value },
    errors,
  };
}

/** Bộ lọc danh sách đơn ứng tuyển: bỏ qua giá trị không hợp lệ (truy vấn chỉ đọc). */
export function validateApplicationListQuery(searchParams: URLSearchParams): ApplicationListQuery {
  const query: ApplicationListQuery = { page: 1, pageSize: 10 };

  const status = asString(searchParams.get('status')).toUpperCase();
  if (APPLICATION_STATUSES.includes(status as ApplicationStatus)) {
    query.status = status as ApplicationStatus;
  }

  const jobId = asRequiredId(searchParams.get('jobId'));
  if (jobId !== null) query.jobId = jobId;

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

/* -------------------------------------------------------------------------- */
/* T15 — Lưu hồ sơ tiềm năng, gửi & phản hồi lời mời (UC16/UC17/UC18)         */
/* -------------------------------------------------------------------------- */

/** T15.1 — lưu/bỏ lưu hồ sơ sinh viên: bắt buộc có studentId. */
export function validateSavedCandidateInput(input: Record<string, unknown>): ValidationResult<{ studentId: number | null }> {
  const errors: FieldErrors = {};
  const studentId = asRequiredId(input.studentId);
  if (studentId === null) errors.studentId = 'Vui lòng chọn ứng viên để lưu.';
  return { values: { studentId }, errors };
}

/** Bộ lọc danh sách hồ sơ đã lưu (tìm theo tên ứng viên) và phân trang. */
export function validateSavedCandidateListQuery(searchParams: URLSearchParams): SavedCandidateListQuery {
  const query: SavedCandidateListQuery = { page: 1, pageSize: 12 };

  const keyword = asString(searchParams.get('keyword'));
  if (keyword) query.keyword = keyword.slice(0, 150);

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

export interface InvitationValues {
  studentId: number | null;
  jobId: number | null;
  message: string | null;
  expiresInDays: number;
}

/** T15.2 — gửi lời mời ứng tuyển: bắt buộc chọn ứng viên & tin (BR10); hạn phản hồi tùy chọn. */
export function validateInvitationInput(input: Record<string, unknown>): ValidationResult<InvitationValues> {
  const errors: FieldErrors = {};

  const studentId = asRequiredId(input.studentId);
  if (studentId === null) errors.studentId = 'Vui lòng chọn ứng viên để mời ứng tuyển.';

  const jobId = asRequiredId(input.jobId);
  if (jobId === null) errors.jobId = 'Vui lòng chọn tin tuyển dụng cho lời mời.';

  const message = asOptionalString(input.message, 2000, 'Lời nhắn');
  if (message.error) errors.message = message.error;

  const expiresInDaysRaw = asOptionalNumber(input.expiresInDays);
  const expiresInDays = expiresInDaysRaw ?? 14;
  if (!Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 90) {
    errors.expiresInDays = 'Hạn phản hồi phải là số ngày từ 1 đến 90.';
  }

  return {
    values: {
      studentId,
      jobId,
      message: message.value,
      expiresInDays: Number.isInteger(expiresInDays) && expiresInDays >= 1 && expiresInDays <= 90 ? expiresInDays : 14,
    },
    errors,
  };
}

/** Bộ lọc danh sách lời mời (theo trạng thái) và phân trang. */
export function validateInvitationListQuery(searchParams: URLSearchParams): InvitationListQuery {
  const query: InvitationListQuery = { page: 1, pageSize: 10 };

  const status = asString(searchParams.get('status')).toUpperCase();
  if (INVITATION_STATUSES.includes(status as InvitationStatus)) {
    query.status = status as InvitationStatus;
  }

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

export interface InvitationResponseValues {
  accept: boolean;
}

/** T15.3 — sinh viên chấp nhận/từ chối lời mời: `action` ∈ ACCEPT|DECLINE. */
export function validateInvitationResponseInput(
  input: Record<string, unknown>,
): ValidationResult<InvitationResponseValues> {
  const errors: FieldErrors = {};
  const action = asString(input.action).toUpperCase();
  if (action !== 'ACCEPT' && action !== 'DECLINE') {
    errors.action = 'Hành động phản hồi lời mời không hợp lệ.';
  }
  return { values: { accept: action === 'ACCEPT' }, errors };
}

/* -------------------------------------------------------------------------- */
/* T16 — Quản lý thông báo (UC19)                                             */
/* -------------------------------------------------------------------------- */

/** T16.2 — bộ lọc danh sách thông báo (theo trạng thái đã đọc) và phân trang. */
export function validateNotificationListQuery(searchParams: URLSearchParams): NotificationListQuery {
  const query: NotificationListQuery = { page: 1, pageSize: 20 };

  const read = asString(searchParams.get('isRead')).toLowerCase();
  if (read === 'true') query.isRead = true;
  else if (read === 'false') query.isRead = false;

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

/* -------------------------------------------------------------------------- */
/* T17 — Quản trị tài khoản người dùng & xác minh doanh nghiệp (UC20/UC21)    */
/* -------------------------------------------------------------------------- */

/** T17.1 — bộ lọc danh sách người dùng (vai trò, trạng thái, từ khóa) và phân trang. */
export function validateAdminUserListQuery(searchParams: URLSearchParams): AdminUserListQuery {
  const query: AdminUserListQuery = { page: 1, pageSize: 12 };

  const role = asString(searchParams.get('role')).toUpperCase();
  if (USER_ROLES.includes(role as UserRole)) query.role = role as UserRole;

  const status = asString(searchParams.get('status')).toUpperCase();
  if (USER_STATUSES.includes(status as UserStatus)) query.status = status as UserStatus;

  const keyword = asString(searchParams.get('keyword'));
  if (keyword) query.keyword = keyword.slice(0, 150);

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

/** T17.1 — cập nhật thông tin tài khoản: họ tên bắt buộc, số điện thoại tùy chọn. */
export function validateAdminUserUpdateInput(input: Record<string, unknown>): ValidationResult<AdminUserUpdateValues> {
  const errors: FieldErrors = {};

  const fullName = asString(input.fullName);
  if (!fullName) {
    errors.fullName = 'Vui lòng nhập họ và tên.';
  } else if (fullName.length > 150) {
    errors.fullName = 'Họ và tên không được vượt quá 150 ký tự.';
  }

  const phoneRaw = asString(input.phone);
  let phone: string | null = null;
  if (phoneRaw) {
    if (!PHONE_PATTERN.test(phoneRaw)) errors.phone = 'Số điện thoại không hợp lệ.';
    else phone = phoneRaw;
  }

  return { values: { fullName, phone }, errors };
}

/** T17.2 — bộ lọc danh sách doanh nghiệp (trạng thái xác minh, từ khóa) và phân trang. */
export function validateAdminCompanyListQuery(searchParams: URLSearchParams): AdminCompanyListQuery {
  const query: AdminCompanyListQuery = { page: 1, pageSize: 12 };

  const status = asString(searchParams.get('verificationStatus')).toUpperCase();
  if (VERIFICATION_STATUSES.includes(status as VerificationStatus)) {
    query.verificationStatus = status as VerificationStatus;
  }

  const keyword = asString(searchParams.get('keyword'));
  if (keyword) query.keyword = keyword.slice(0, 150);

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

export interface CompanyVerificationValues {
  decision: AdminCompanyDecision | null;
  rejectionReason: string | null;
}

/** T17.2 — quyết định xác minh: duyệt/từ chối; bắt buộc lý do khi từ chối. */
export function validateCompanyVerificationInput(
  input: Record<string, unknown>,
): ValidationResult<CompanyVerificationValues> {
  const errors: FieldErrors = {};

  const decisionRaw = asString(input.decision).toUpperCase();
  const decision = ADMIN_COMPANY_DECISIONS.includes(decisionRaw as AdminCompanyDecision)
    ? (decisionRaw as AdminCompanyDecision)
    : null;
  if (!decision) errors.decision = 'Quyết định xác minh không hợp lệ.';

  const reason = asOptionalString(input.rejectionReason, 1000, 'Lý do từ chối');
  if (reason.error) errors.rejectionReason = reason.error;
  if (decision === 'REJECTED' && !reason.value && !errors.rejectionReason) {
    errors.rejectionReason = 'Vui lòng nhập lý do từ chối xác minh.';
  }

  return { values: { decision, rejectionReason: reason.value }, errors };
}

/* -------------------------------------------------------------------------- */
/* T18 — Kiểm duyệt tin tuyển dụng & quản lý danh mục dữ liệu (UC22/UC23)     */
/* -------------------------------------------------------------------------- */

/** T18.1 — bộ lọc danh sách tin cho admin (trạng thái, từ khóa) và phân trang. */
export function validateAdminJobListQuery(searchParams: URLSearchParams): AdminJobListQuery {
  const query: AdminJobListQuery = { page: 1, pageSize: 12 };

  const status = asString(searchParams.get('status')).toUpperCase();
  if (JOB_STATUSES.includes(status as JobStatus)) query.status = status as JobStatus;

  const keyword = asString(searchParams.get('keyword'));
  if (keyword) query.keyword = keyword.slice(0, 150);

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

export interface JobModerationValues {
  decision: AdminJobDecision | null;
  rejectionReason: string | null;
}

/** T18.1 — quyết định kiểm duyệt tin: duyệt đăng (PUBLISHED) hoặc từ chối (REJECTED + lý do). */
export function validateJobModerationInput(
  input: Record<string, unknown>,
): ValidationResult<JobModerationValues> {
  const errors: FieldErrors = {};

  const decisionRaw = asString(input.decision).toUpperCase();
  const decision = ADMIN_JOB_DECISIONS.includes(decisionRaw as AdminJobDecision)
    ? (decisionRaw as AdminJobDecision)
    : null;
  if (!decision) errors.decision = 'Quyết định kiểm duyệt không hợp lệ.';

  const reason = asOptionalString(input.rejectionReason, 1000, 'Lý do từ chối');
  if (reason.error) errors.rejectionReason = reason.error;
  if (decision === 'REJECTED' && !reason.value && !errors.rejectionReason) {
    errors.rejectionReason = 'Vui lòng nhập lý do từ chối tin tuyển dụng.';
  }

  return { values: { decision, rejectionReason: reason.value }, errors };
}

/** T18.2 — kiểm tra tham số đường dẫn `[type]` có thuộc 4 danh mục hợp lệ. */
export function validateCatalogTypeParam(value: string): CatalogType | null {
  return CATALOG_TYPES.includes(value as CatalogType) ? (value as CatalogType) : null;
}

/** T18.2 — bộ lọc danh sách danh mục (từ khóa, trạng thái hoạt động) và phân trang. */
export function validateAdminCatalogListQuery(searchParams: URLSearchParams): AdminCatalogListQuery {
  const query: AdminCatalogListQuery = { page: 1, pageSize: 12 };

  const keyword = asString(searchParams.get('keyword'));
  if (keyword) query.keyword = keyword.slice(0, 150);

  const isActiveRaw = asString(searchParams.get('isActive')).toLowerCase();
  if (isActiveRaw === 'true') query.isActive = true;
  else if (isActiveRaw === 'false') query.isActive = false;

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

/** Đọc giá trị boolean từ JSON/chuỗi form; trả về mặc định khi thiếu/không hợp lệ. */
function toBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return fallback;
}

/** T18.2 — giá trị thêm/sửa một mục danh mục; áp ràng buộc riêng theo từng loại. */
export function validateCatalogInput(
  type: CatalogType,
  input: Record<string, unknown>,
): ValidationResult<AdminCatalogValues> {
  const errors: FieldErrors = {};

  const name = asString(input.name);
  const nameMax = type === 'universities' ? 255 : 150;
  if (!name) {
    errors.name = 'Vui lòng nhập tên danh mục.';
  } else if (name.length > nameMax) {
    errors.name = `Tên danh mục không được vượt quá ${nameMax} ký tự.`;
  }

  let code: string | null = null;
  if (type === 'universities' || type === 'majors') {
    const parsed = asOptionalString(input.code, 50, 'Mã danh mục');
    if (parsed.error) errors.code = parsed.error;
    code = parsed.value;
  }

  let category: SkillCategory | null = null;
  if (type === 'skills') {
    const raw = asString(input.category).toUpperCase();
    if (!raw) {
      errors.category = 'Vui lòng chọn nhóm kỹ năng.';
    } else if (!SKILL_CATEGORIES.includes(raw as SkillCategory)) {
      errors.category = 'Nhóm kỹ năng không hợp lệ.';
    } else {
      category = raw as SkillCategory;
    }
  }

  let description: string | null = null;
  if (type !== 'universities') {
    const parsed = asOptionalString(input.description, 1000, 'Mô tả');
    if (parsed.error) errors.description = parsed.error;
    description = parsed.value;
  }

  let address: string | null = null;
  let province: string | null = null;
  if (type === 'universities') {
    const parsedAddress = asOptionalString(input.address, 500, 'Địa chỉ');
    if (parsedAddress.error) errors.address = parsedAddress.error;
    address = parsedAddress.value;

    const parsedProvince = asOptionalString(input.province, 100, 'Tỉnh/Thành phố');
    if (parsedProvince.error) errors.province = parsedProvince.error;
    province = parsedProvince.value;
  }

  const isActive = toBoolean(input.isActive, true);

  return {
    values: { name, code, category, description, address, province, isActive },
    errors,
  };
}

/* -------------------------------------------------------------------------- */
/* T19 — Cấu hình Matching & quản lý báo cáo vi phạm (UC24/UC25)              */
/* -------------------------------------------------------------------------- */

const MATCHING_WEIGHT_FIELDS = [
  { key: 'skill', label: 'kỹ năng' },
  { key: 'major', label: 'ngành học' },
  { key: 'level', label: 'cấp bậc' },
  { key: 'workMode', label: 'hình thức làm việc' },
  { key: 'location', label: 'địa điểm' },
  { key: 'portfolio', label: 'dự án cá nhân' },
] as const;

const MATCHING_THRESHOLD_FIELDS = [
  { key: 'veryHigh', label: 'Rất phù hợp' },
  { key: 'good', label: 'Phù hợp' },
  { key: 'fair', label: 'Tạm được' },
] as const;

/** Đọc một giá trị điểm 0–100; trả về lỗi khi thiếu hoặc ngoài khoảng. */
function readScoreField(
  value: unknown,
  missingMessage: string,
  rangeMessage: string,
): { value: number | null; error?: string } {
  const parsed = asOptionalNumber(value);
  if (parsed === null) return { value: null, error: missingMessage };
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return { value: null, error: rangeMessage };
  }
  return { value: parsed };
}

/** T19.1 — cấu hình Matching: 6 trọng số (tổng = 100) + 3 ngưỡng phân loại giảm dần. */
export function validateMatchingConfigInput(
  input: Record<string, unknown>,
): ValidationResult<MatchingConfigValues> {
  const errors: FieldErrors = {};
  const weightsInput = (
    typeof input.weights === 'object' && input.weights !== null ? input.weights : {}
  ) as Record<string, unknown>;
  const thresholdsInput = (
    typeof input.thresholds === 'object' && input.thresholds !== null ? input.thresholds : {}
  ) as Record<string, unknown>;

  const weights: MatchingConfigValues['weights'] = {
    skill: 0,
    major: 0,
    level: 0,
    workMode: 0,
    location: 0,
    portfolio: 0,
  };

  let weightErrorCount = 0;
  let weightTotal = 0;
  for (const { key, label } of MATCHING_WEIGHT_FIELDS) {
    const field = readScoreField(
      weightsInput[key],
      `Vui lòng nhập trọng số ${label}.`,
      `Trọng số ${label} phải từ 0 đến 100.`,
    );
    if (field.error) {
      errors[`weights.${key}`] = field.error;
      weightErrorCount += 1;
      continue;
    }
    weights[key] = field.value as number;
    weightTotal += field.value as number;
  }

  if (weightErrorCount === 0 && Math.abs(weightTotal - 100) > 0.001) {
    errors.weights = 'Tổng trọng số của 6 tiêu chí phải bằng 100%.';
  }

  const thresholds: MatchingConfigValues['thresholds'] = { veryHigh: 0, good: 0, fair: 0 };
  let thresholdErrorCount = 0;
  for (const { key, label } of MATCHING_THRESHOLD_FIELDS) {
    const field = readScoreField(
      thresholdsInput[key],
      `Vui lòng nhập ngưỡng “${label}”.`,
      `Ngưỡng “${label}” phải từ 0 đến 100.`,
    );
    if (field.error) {
      errors[`thresholds.${key}`] = field.error;
      thresholdErrorCount += 1;
      continue;
    }
    thresholds[key] = field.value as number;
  }

  if (thresholdErrorCount === 0 && !(thresholds.veryHigh > thresholds.good && thresholds.good > thresholds.fair)) {
    errors.thresholds = 'Ngưỡng phân loại phải giảm dần: Rất phù hợp > Phù hợp > Tạm được.';
  }

  return { values: { weights, thresholds }, errors };
}

/** T19.2 — bộ lọc danh sách báo cáo (trạng thái, loại đối tượng) và phân trang. */
export function validateAdminReportListQuery(searchParams: URLSearchParams): AdminReportListQuery {
  const query: AdminReportListQuery = { page: 1, pageSize: 12 };

  const status = asString(searchParams.get('status')).toUpperCase();
  if (REPORT_STATUSES.includes(status as ReportStatus)) query.status = status as ReportStatus;

  const targetType = asString(searchParams.get('targetType')).toUpperCase();
  if (REPORT_TARGET_TYPES.includes(targetType as ReportTargetType)) {
    query.targetType = targetType as ReportTargetType;
  }

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}

export interface ReportHandleValues {
  decision: AdminReportDecision | null;
  resolutionNote: string | null;
}

/** T19.2 — quyết định xử lý báo cáo (RESOLVED/REJECTED) với ghi chú bắt buộc. */
export function validateReportHandleInput(
  input: Record<string, unknown>,
): ValidationResult<ReportHandleValues> {
  const errors: FieldErrors = {};

  const decisionRaw = asString(input.decision).toUpperCase();
  const decision = ADMIN_REPORT_DECISIONS.includes(decisionRaw as AdminReportDecision)
    ? (decisionRaw as AdminReportDecision)
    : null;
  if (!decision) errors.decision = 'Quyết định xử lý báo cáo không hợp lệ.';

  const note = asOptionalString(input.resolutionNote, 1000, 'Ghi chú xử lý');
  if (note.error) errors.resolutionNote = note.error;
  if (!note.value && !errors.resolutionNote) {
    errors.resolutionNote = 'Vui lòng nhập ghi chú xử lý báo cáo.';
  }

  return { values: { decision, resolutionNote: note.value }, errors };
}

/* -------------------------------------------------------------------------- */
/* T20 — Thống kê, nhật ký hệ thống & hoàn thiện tổng thể (UC26)              */
/* -------------------------------------------------------------------------- */

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  return !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** T20.1 — bộ lọc khoảng thời gian thống kê; mặc định 12 tháng gần nhất. */
export function validateAdminStatisticsQuery(searchParams: URLSearchParams): AdminStatisticsQuery {
  const today = new Date();
  const defaultFrom = toIsoDate(new Date(today.getFullYear(), today.getMonth() - 11, 1));
  const defaultTo = toIsoDate(today);

  const fromRaw = asString(searchParams.get('from'));
  const toRaw = asString(searchParams.get('to'));
  const from = isIsoDate(fromRaw) ? fromRaw : defaultFrom;
  const to = isIsoDate(toRaw) ? toRaw : defaultTo;

  if (from > to) {
    return { from: defaultFrom, to: defaultTo };
  }
  return { from, to };
}

/** T20.2 — bộ lọc nhật ký (người thực hiện, hành động, đối tượng, khoảng thời gian) và phân trang. */
export function validateAdminAuditLogListQuery(searchParams: URLSearchParams): AdminAuditLogListQuery {
  const query: AdminAuditLogListQuery = { page: 1, pageSize: 20 };

  const userId = asOptionalNumber(searchParams.get('userId'));
  if (userId !== null && Number.isInteger(userId) && userId > 0) query.userId = userId;

  const action = asString(searchParams.get('action'));
  if (action) query.action = action.slice(0, 100);

  const entityType = asString(searchParams.get('entityType'));
  if (entityType) query.entityType = entityType.slice(0, 100);

  const from = asString(searchParams.get('from'));
  if (isIsoDate(from)) query.from = from;

  const to = asString(searchParams.get('to'));
  if (isIsoDate(to)) query.to = to;

  const page = asOptionalNumber(searchParams.get('page'));
  if (page !== null && Number.isInteger(page) && page > 0) query.page = page;

  const pageSize = asOptionalNumber(searchParams.get('pageSize'));
  if (pageSize !== null && Number.isInteger(pageSize) && pageSize > 0) {
    query.pageSize = Math.min(pageSize, 50);
  }

  return query;
}
