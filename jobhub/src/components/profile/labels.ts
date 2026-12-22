import type {
  ExperienceEmploymentType,
  Proficiency,
  ProfileVisibility,
  SkillCategory,
  WorkMode,
} from '@/types/enums';

/** Nhãn tiếng Việt cho các giá trị ENUM hiển thị trong hồ sơ sinh viên (T04/T05). */

export const PROFILE_VISIBILITY_LABELS: Record<ProfileVisibility, string> = {
  PUBLIC: 'Công khai',
  EMPLOYERS: 'Chỉ nhà tuyển dụng',
  PRIVATE: 'Riêng tư',
};

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
  TECHNICAL: 'Kỹ thuật',
  SOFT: 'Kỹ năng mềm',
  LANGUAGE: 'Ngoại ngữ',
};

export const PROFICIENCY_LABELS: Record<Proficiency, string> = {
  BEGINNER: 'Mới bắt đầu',
  INTERMEDIATE: 'Trung bình',
  ADVANCED: 'Thành thạo',
  EXPERT: 'Chuyên gia',
};

export const EMPLOYMENT_TYPE_LABELS: Record<ExperienceEmploymentType, string> = {
  INTERNSHIP: 'Thực tập',
  PART_TIME: 'Bán thời gian',
  FULL_TIME: 'Toàn thời gian',
  FREELANCE: 'Tự do',
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: 'Tại văn phòng',
  REMOTE: 'Làm việc từ xa',
  HYBRID: 'Kết hợp',
};

/** Định dạng `YYYY-MM` / `YYYY-MM-DD` thành `MM/YYYY` để hiển thị gọn. */
export function formatMonthYear(value: string | null): string {
  if (!value) return '';
  const [year, month] = value.split('-');
  return month ? `${month}/${year}` : year;
}
