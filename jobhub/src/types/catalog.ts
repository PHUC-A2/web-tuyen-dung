import type { SkillCategory } from './enums';

/**
 * DTO cho khu vực quản trị (T18.2 — UC23): quản lý danh mục dùng chung
 * (trường học, ngành học, kỹ năng, lĩnh vực hoạt động).
 */

/** Bốn danh mục dùng chung, khớp tham số route `[type]`. */
export const CATALOG_TYPES = ['universities', 'majors', 'skills', 'industries'] as const;
export type CatalogType = (typeof CATALOG_TYPES)[number];

export interface AdminCatalogItemDto {
  id: number;
  name: string;
  /** Mã danh mục (chỉ `universities`/`majors` có). */
  code: string | null;
  /** Nhóm kỹ năng (chỉ `skills` có). */
  category: SkillCategory | null;
  description: string | null;
  /** Địa chỉ (chỉ `universities` có). */
  address: string | null;
  /** Tỉnh/Thành phố (chỉ `universities` có). */
  province: string | null;
  isActive: boolean;
  /** Số bản ghi đang tham chiếu tới mục này (dùng để chặn xóa). */
  referenceCount: number;
  createdAt: string;
}

/** Bộ lọc danh sách danh mục (từ khóa, trạng thái hoạt động) và phân trang. */
export interface AdminCatalogListQuery {
  keyword?: string;
  isActive?: boolean;
  page: number;
  pageSize: number;
}

export interface AdminCatalogListDto {
  items: AdminCatalogItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Giá trị dùng chung khi thêm/sửa một mục danh mục. */
export interface AdminCatalogValues {
  name: string;
  code: string | null;
  category: SkillCategory | null;
  description: string | null;
  address: string | null;
  province: string | null;
  isActive: boolean;
}
