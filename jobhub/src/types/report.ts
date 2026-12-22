import type { ReportStatus, ReportTargetType } from './enums';

/**
 * DTO cho khu vực quản trị (T19.2 — UC25): quản lý báo cáo vi phạm.
 * Admin xem danh sách báo cáo, xem đối tượng bị báo cáo và xử lý (chấp nhận/từ chối).
 */

/** Tóm tắt đối tượng bị báo cáo (tra cứu động theo `target_type` + `target_id`). */
export interface ReportTargetSummaryDto {
  type: ReportTargetType;
  id: number;
  /** Tên hiển thị của đối tượng (họ tên / tên doanh nghiệp / tiêu đề tin). */
  label: string | null;
  /** Thông tin phụ (email / định danh / doanh nghiệp). */
  subtitle: string | null;
  /** Liên kết tới trang công khai của đối tượng nếu có. */
  href: string | null;
  /** `false` khi đối tượng đã bị xóa khỏi hệ thống. */
  exists: boolean;
}

export interface AdminReportListItemDto {
  id: number;
  targetType: ReportTargetType;
  targetId: number;
  targetLabel: string | null;
  reason: string;
  reporterName: string | null;
  reporterEmail: string | null;
  status: ReportStatus;
  createdAt: string;
  handledAt: string | null;
}

/** Bộ lọc danh sách báo cáo (trạng thái, loại đối tượng) và phân trang. */
export interface AdminReportListQuery {
  status?: ReportStatus;
  targetType?: ReportTargetType;
  page: number;
  pageSize: number;
}

export interface AdminReportListDto {
  items: AdminReportListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AdminReportDetailDto extends AdminReportListItemDto {
  description: string | null;
  resolutionNote: string | null;
  handledById: number | null;
  handledByName: string | null;
  target: ReportTargetSummaryDto;
}

/** Quyết định xử lý báo cáo: chấp nhận vi phạm (RESOLVED) hoặc bác bỏ (REJECTED). */
export const ADMIN_REPORT_DECISIONS = ['RESOLVED', 'REJECTED'] as const;
export type AdminReportDecision = (typeof ADMIN_REPORT_DECISIONS)[number];
