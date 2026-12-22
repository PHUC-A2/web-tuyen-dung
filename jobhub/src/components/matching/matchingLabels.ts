import type { BadgeVariant } from '@/components/ui';
import { MATCHING_CRITERIA, type MatchingCriteriaKey, type MatchingLevel } from '@/types/matching';

/** Nhãn tiếng Việt & tiện ích hiển thị cho kết quả Matching (T12/T13 — UC11/UC12). */

export const MATCHING_LEVEL_LABELS: Record<MatchingLevel, string> = {
  VERY_HIGH: 'Rất phù hợp',
  GOOD: 'Phù hợp',
  FAIR: 'Tạm được',
  LOW: 'Chưa phù hợp',
};

/** Màu Semantic cho từng mức phù hợp (không tự tạo màu trạng thái mới). */
export const MATCHING_LEVEL_VARIANTS: Record<MatchingLevel, BadgeVariant> = {
  VERY_HIGH: 'success',
  GOOD: 'primary',
  FAIR: 'warning',
  LOW: 'neutral',
};

export const MATCHING_CRITERIA_LABELS: Record<MatchingCriteriaKey, string> = {
  skills: 'Kỹ năng',
  major: 'Ngành học',
  level: 'Cấp bậc',
  workMode: 'Hình thức làm việc',
  location: 'Địa điểm',
  portfolio: 'Portfolio',
};

/** Nhãn 6 tiêu chí theo thứ tự hiển thị cố định. */
export const MATCHING_CRITERIA_ROWS: { key: MatchingCriteriaKey; label: string }[] = MATCHING_CRITERIA.map(
  (key) => ({ key, label: MATCHING_CRITERIA_LABELS[key] }),
);

/** Danh sách mức phù hợp dùng cho bộ lọc (Select). */
export const MATCHING_LEVEL_OPTIONS: { value: MatchingLevel; label: string }[] = (
  Object.keys(MATCHING_LEVEL_LABELS) as MatchingLevel[]
).map((value) => ({ value, label: MATCHING_LEVEL_LABELS[value] }));

/** Ngưỡng coi một tiêu chí là "phù hợp" khi hiển thị nhãn tóm tắt. */
export const CRITERIA_MATCHED_THRESHOLD = 70;

/** Điểm Matching 0–100 hiển thị dạng phần trăm nguyên. */
export function formatMatchScore(score: number): string {
  return `${Math.round(score)}%`;
}
