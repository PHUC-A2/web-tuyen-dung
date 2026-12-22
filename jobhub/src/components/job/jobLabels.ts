import type {
  JobEmploymentType,
  JobLevel,
  JobMajorRelevance,
  JobSkillRequirement,
  JobStatus,
  WorkMode,
} from '@/types/enums';

/** Nhãn tiếng Việt & tiện ích hiển thị cho tin tuyển dụng (T08 — quản lý, T09 — tìm kiếm). */

export const JOB_EMPLOYMENT_TYPE_LABELS: Record<JobEmploymentType, string> = {
  INTERNSHIP: 'Thực tập',
  FULL_TIME: 'Toàn thời gian',
  PART_TIME: 'Bán thời gian',
  CONTRACT: 'Hợp đồng',
  FREELANCE: 'Tự do',
};

export const JOB_WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: 'Tại văn phòng',
  REMOTE: 'Làm việc từ xa',
  HYBRID: 'Kết hợp',
};

export const JOB_LEVEL_LABELS: Record<JobLevel, string> = {
  INTERN: 'Thực tập sinh',
  FRESHER: 'Mới tốt nghiệp',
  JUNIOR: 'Nhân viên',
  MIDDLE: 'Chuyên viên',
  SENIOR: 'Chuyên gia',
};

export const JOB_SKILL_REQUIREMENT_LABELS: Record<JobSkillRequirement, string> = {
  REQUIRED: 'Bắt buộc',
  PREFERRED: 'Ưu tiên',
};

export const JOB_MAJOR_RELEVANCE_LABELS: Record<JobMajorRelevance, string> = {
  REQUIRED: 'Bắt buộc',
  PREFERRED: 'Ưu tiên',
  RELATED: 'Liên quan',
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  DRAFT: 'Bản nháp',
  PENDING_APPROVAL: 'Chờ duyệt',
  PUBLISHED: 'Đã đăng',
  REJECTED: 'Bị từ chối',
  CLOSED: 'Đã đóng',
  EXPIRED: 'Hết hạn',
};

/** Danh sách tỉnh/thành phố phục vụ bộ lọc địa điểm (T09.1). */
export const PROVINCES: string[] = [
  'An Giang',
  'Bà Rịa - Vũng Tàu',
  'Bắc Giang',
  'Bắc Kạn',
  'Bạc Liêu',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Định',
  'Bình Dương',
  'Bình Phước',
  'Bình Thuận',
  'Cà Mau',
  'Cao Bằng',
  'Cần Thơ',
  'Đà Nẵng',
  'Đắk Lắk',
  'Đắk Nông',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Giang',
  'Hà Nam',
  'Hà Nội',
  'Hà Tĩnh',
  'Hải Dương',
  'Hải Phòng',
  'Hậu Giang',
  'Hòa Bình',
  'Hưng Yên',
  'Khánh Hòa',
  'Kiên Giang',
  'Kon Tum',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Bình',
  'Ninh Thuận',
  'Phú Thọ',
  'Phú Yên',
  'Quảng Bình',
  'Quảng Nam',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Thừa Thiên Huế',
  'Tiền Giang',
  'TP. Hồ Chí Minh',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
];

/** Nhóm mức lương preset dùng cho bộ lọc (T09.1). */
export const SALARY_RANGE_OPTIONS: { value: string; label: string; min?: number; max?: number }[] = [
  { value: 'under-5', label: 'Dưới 5 triệu', max: 5000000 },
  { value: '5-10', label: '5 - 10 triệu', min: 5000000, max: 10000000 },
  { value: '10-20', label: '10 - 20 triệu', min: 10000000, max: 20000000 },
  { value: '20-35', label: '20 - 35 triệu', min: 20000000, max: 35000000 },
  { value: 'over-35', label: 'Trên 35 triệu', min: 35000000 },
];

/** Định dạng một số tiền theo đơn vị tiền tệ (VNĐ hiển thị dạng "VNĐ"). */
function formatAmount(value: number, currency: string): string {
  return `${value.toLocaleString('vi-VN')} ${currency === 'VND' ? 'VNĐ' : currency}`;
}

/** Hiển thị khoảng lương: "Thỏa thuận" khi thương lượng hoặc không có dữ liệu. */
export function formatJobSalary(
  salaryMin: number | null,
  salaryMax: number | null,
  currency: string,
  isNegotiable: boolean,
): string {
  if (isNegotiable || (salaryMin === null && salaryMax === null)) return 'Thỏa thuận';
  if (salaryMin !== null && salaryMax !== null) {
    if (salaryMin === salaryMax) return formatAmount(salaryMin, currency);
    return `${formatAmount(salaryMin, currency)} - ${formatAmount(salaryMax, currency)}`;
  }
  if (salaryMin !== null) return `Từ ${formatAmount(salaryMin, currency)}`;
  return `Đến ${formatAmount(salaryMax as number, currency)}`;
}

/** Định dạng ngày ISO (`YYYY-MM-DD` hoặc ISO datetime) thành `dd/mm/yyyy`. */
export function formatJobDate(value: string | null): string {
  if (!value) return '';
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('vi-VN');
}
