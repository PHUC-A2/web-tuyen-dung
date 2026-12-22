/**
 * DTO cho T20.2 — Nhật ký hoạt động (UC26, BR13).
 * Admin tra cứu nhật ký thao tác quan trọng: người thực hiện, hành động, đối tượng, thời điểm, giá trị cũ/mới.
 */

/** Bộ lọc nhật ký: người thực hiện, hành động, loại đối tượng, khoảng thời gian và phân trang. */
export interface AdminAuditLogListQuery {
  userId?: number;
  action?: string;
  entityType?: string;
  /** `YYYY-MM-DD` (bao gồm). */
  from?: string;
  /** `YYYY-MM-DD` (bao gồm). */
  to?: string;
  page: number;
  pageSize: number;
}

/** Người dùng từng xuất hiện trong nhật ký (dùng cho bộ lọc "người thực hiện"). */
export interface AdminAuditLogActorDto {
  id: number;
  fullName: string;
  email: string;
}

export interface AdminAuditLogListItemDto {
  id: number;
  userId: number | null;
  userName: string | null;
  userEmail: string | null;
  action: string;
  entityType: string | null;
  entityId: number | null;
  ipAddress: string | null;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: string;
}

/** Tùy chọn lọc lấy từ dữ liệu nhật ký hiện có. */
export interface AdminAuditLogFiltersDto {
  actions: string[];
  entityTypes: string[];
  actors: AdminAuditLogActorDto[];
}

export interface AdminAuditLogListDto {
  items: AdminAuditLogListItemDto[];
  filters: AdminAuditLogFiltersDto;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
