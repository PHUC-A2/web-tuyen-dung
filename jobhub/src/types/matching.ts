/**
 * DTO & interface cho lõi Matching (T11 — UC11/UC12 phần lõi).
 * Điểm Matching là mức tương đồng theo tiêu chí, KHÔNG phải xác suất trúng tuyển.
 */

/** Sáu tiêu chí Matching theo tài liệu (BR07 — tính theo từng cặp sinh viên – tin). */
export const MATCHING_CRITERIA = [
  'skills',
  'major',
  'level',
  'workMode',
  'location',
  'portfolio',
] as const;
export type MatchingCriteriaKey = (typeof MATCHING_CRITERIA)[number];

/** Bộ trọng số (tổng = 100) đọc từ `matching_configurations`. */
export interface MatchingWeightsDto {
  skill: number;
  major: number;
  level: number;
  workMode: number;
  location: number;
  portfolio: number;
}

/** Ngưỡng phân loại mức phù hợp (thang điểm 0–100). */
export interface MatchingThresholdsDto {
  veryHigh: number;
  good: number;
  fair: number;
}

/** Cấu hình Matching đang áp dụng (GET /api/matching/config). */
export interface MatchingConfigDto {
  id: number;
  version: number;
  weights: MatchingWeightsDto;
  thresholds: MatchingThresholdsDto;
  isActive: boolean;
  createdAt: string | null;
}

/** Mức phù hợp suy ra từ ngưỡng: rất phù hợp → chưa phù hợp. */
export type MatchingLevel = 'VERY_HIGH' | 'GOOD' | 'FAIR' | 'LOW';

/** Chi tiết một tiêu chí: điểm 0–100 kèm lý do; kỹ năng có thêm matched/missing (BR08). */
export interface MatchingCriteriaDetailDto {
  score: number;
  reason: string;
  matched?: string[];
  missing?: string[];
}

/** Phần giải thích 6 tiêu chí (lưu trong `matching_results.explanation`). */
export interface MatchingExplanationDto {
  skills: MatchingCriteriaDetailDto;
  major: MatchingCriteriaDetailDto;
  level: MatchingCriteriaDetailDto;
  workMode: MatchingCriteriaDetailDto;
  location: MatchingCriteriaDetailDto;
  portfolio: MatchingCriteriaDetailDto;
}

/** Kết quả Matching đã lưu cho một cặp sinh viên – tin tuyển dụng. */
export interface MatchingResultDto {
  id: number;
  studentId: number;
  jobId: number;
  configId: number;
  totalScore: number;
  skillScore: number;
  majorScore: number;
  levelScore: number;
  workModeScore: number;
  locationScore: number;
  portfolioScore: number;
  /** Mức phù hợp suy ra từ ngưỡng của cấu hình đang áp dụng. */
  level: MatchingLevel;
  explanation: MatchingExplanationDto | null;
  calculatedAt: string;
}

/** Phạm vi tính lại kết quả Matching (batch đơn giản). */
export const MATCHING_RECALCULATE_SCOPES = ['PAIR', 'STUDENT', 'JOB', 'ALL'] as const;
export type MatchingRecalculateScope = (typeof MATCHING_RECALCULATE_SCOPES)[number];

/** Tham số tính lại (POST /api/matching/recalculate). */
export interface MatchingRecalculateInput {
  scope: MatchingRecalculateScope;
  studentId?: number;
  jobId?: number;
}

/** Kết quả một lần tính lại kèm thống kê. */
export interface MatchingRecalculateResultDto {
  scope: MatchingRecalculateScope;
  configId: number;
  configVersion: number;
  /** Số cặp sinh viên – tin được xử lý. */
  pairs: number;
  created: number;
  updated: number;
  durationMs: number;
}
