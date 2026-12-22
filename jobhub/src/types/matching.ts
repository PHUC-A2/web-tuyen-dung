/**
 * DTO & interface cho lõi Matching (T11 — UC11/UC12 phần lõi) và gợi ý (T12/T13).
 * Điểm Matching là mức tương đồng theo tiêu chí, KHÔNG phải xác suất trúng tuyển.
 */

import type { CandidateListItemDto } from './candidate';
import type { JobListItemDto } from './job';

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
export const MATCHING_LEVELS = ['VERY_HIGH', 'GOOD', 'FAIR', 'LOW'] as const;
export type MatchingLevel = (typeof MATCHING_LEVELS)[number];

/** T19.1 — giá trị cấu hình Matching admin gửi lên khi lưu phiên bản mới. */
export interface MatchingConfigValues {
  weights: MatchingWeightsDto;
  thresholds: MatchingThresholdsDto;
}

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

/* -------------------------------------------------------------------------- */
/* T12/T13 — Gợi ý việc làm cho sinh viên & gợi ý ứng viên cho nhà tuyển dụng */
/* -------------------------------------------------------------------------- */

/** Bộ lọc & phân trang dùng chung cho danh sách gợi ý (lọc theo mức phù hợp). */
export interface MatchingSuggestionQuery {
  level?: MatchingLevel;
  page: number;
  pageSize: number;
}

/** Một gợi ý việc làm cho sinh viên: Job Card kèm điểm & lý do phù hợp (T12.2). */
export interface MatchingJobSuggestionDto {
  job: JobListItemDto;
  /** Điểm Matching 0–100 (xếp hạng giảm dần). */
  score: number;
  level: MatchingLevel;
  explanation: MatchingExplanationDto | null;
}

/** Kết quả phân trang danh sách việc làm gợi ý (GET /api/matching/jobs). */
export interface MatchingJobSuggestionListDto {
  items: MatchingJobSuggestionDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Một gợi ý ứng viên cho tin tuyển dụng: Ứng viên kèm điểm & lý do phù hợp (T13.2). */
export interface MatchingCandidateSuggestionDto {
  candidate: CandidateListItemDto;
  /** Điểm Matching 0–100 (xếp hạng giảm dần). */
  score: number;
  level: MatchingLevel;
  explanation: MatchingExplanationDto | null;
}

/** Kết quả phân trang danh sách ứng viên gợi ý (GET /api/matching/candidates). */
export interface MatchingCandidateSuggestionListDto {
  items: MatchingCandidateSuggestionDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
