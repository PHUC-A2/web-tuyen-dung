import type {
  ExperienceEmploymentType,
  Proficiency,
  ProfileVisibility,
  SkillCategory,
} from '@/types/enums';

/** Nhãn tiếng Việt & tiện ích hiển thị cho hồ sơ ứng viên (T10 — UC10). */

export const PROFICIENCY_LABELS: Record<Proficiency, string> = {
  BEGINNER: 'Cơ bản',
  INTERMEDIATE: 'Trung bình',
  ADVANCED: 'Thành thạo',
  EXPERT: 'Chuyên gia',
};

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
  TECHNICAL: 'Kỹ thuật',
  SOFT: 'Kỹ năng mềm',
  LANGUAGE: 'Ngoại ngữ',
};

export const EXPERIENCE_EMPLOYMENT_TYPE_LABELS: Record<ExperienceEmploymentType, string> = {
  INTERNSHIP: 'Thực tập',
  PART_TIME: 'Bán thời gian',
  FULL_TIME: 'Toàn thời gian',
  FREELANCE: 'Tự do',
};

export const PROFILE_VISIBILITY_LABELS: Record<ProfileVisibility, string> = {
  PUBLIC: 'Công khai',
  EMPLOYERS: 'Nhà tuyển dụng',
  PRIVATE: 'Riêng tư',
};

/** Định dạng một số tiền theo đơn vị tiền tệ (VNĐ hiển thị dạng "VNĐ"). */
function formatAmount(value: number, currency: string): string {
  return `${value.toLocaleString('vi-VN')} ${currency === 'VND' ? 'VNĐ' : currency}`;
}

/** Hiển thị khoảng lương mong muốn: "Thỏa thuận" khi không có dữ liệu. */
export function formatDesiredSalary(
  salaryMin: number | null,
  salaryMax: number | null,
  currency: string,
): string {
  if (salaryMin === null && salaryMax === null) return 'Thỏa thuận';
  if (salaryMin !== null && salaryMax !== null) {
    if (salaryMin === salaryMax) return formatAmount(salaryMin, currency);
    return `${formatAmount(salaryMin, currency)} - ${formatAmount(salaryMax, currency)}`;
  }
  if (salaryMin !== null) return `Từ ${formatAmount(salaryMin, currency)}`;
  return `Đến ${formatAmount(salaryMax as number, currency)}`;
}

/** Định dạng ngày ISO (`YYYY-MM-DD` hoặc ISO datetime) thành `mm/yyyy` (dùng cho học vấn/kinh nghiệm). */
export function formatMonthYear(value: string | null): string {
  if (!value) return '';
  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (match) return `${match[2]}/${match[1]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

/** Khoảng thời gian dạng "mm/yyyy - mm/yyyy" hoặc "mm/yyyy - Hiện tại". */
export function formatPeriod(start: string | null, end: string | null, isCurrent = false): string {
  const from = formatMonthYear(start);
  if (isCurrent) return `${from} - Hiện tại`;
  const to = formatMonthYear(end);
  return to ? `${from} - ${to}` : from;
}
