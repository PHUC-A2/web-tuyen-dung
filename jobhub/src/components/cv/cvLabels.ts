import type { ResumeAnalysisStatus, ResumeSourceType, ResumeStatus } from '@/types/enums';
import type { ResumeTemplate } from '@/types/resume';

/** Nhãn tiếng Việt cho các giá trị ENUM của CV (T06 — UC05/UC06). */

export const RESUME_TEMPLATE_LABELS: Record<ResumeTemplate, string> = {
  CLASSIC: 'Cổ điển',
  MODERN: 'Hiện đại',
  MINIMAL: 'Tối giản',
};

export const RESUME_SOURCE_LABELS: Record<ResumeSourceType, string> = {
  BUILT: 'Tạo trực tuyến',
  UPLOADED: 'Tải lên',
};

export const RESUME_STATUS_LABELS: Record<ResumeStatus, string> = {
  ACTIVE: 'Đang dùng',
  ARCHIVED: 'Đã lưu trữ',
};

export const ANALYSIS_STATUS_LABELS: Record<ResumeAnalysisStatus, string> = {
  PENDING: 'Chờ xử lý',
  PROCESSING: 'Đang phân tích',
  COMPLETED: 'Đã phân tích',
  FAILED: 'Phân tích lỗi',
  CONFIRMED: 'Đã xác nhận',
};

/** Định dạng ngày giờ ISO thành `dd/mm/yyyy` để hiển thị gọn. */
export function formatResumeDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN');
}
