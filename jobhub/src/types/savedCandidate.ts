import type { CandidateListItemDto } from './candidate';

/**
 * DTO hồ sơ sinh viên tiềm năng được nhà tuyển dụng lưu (T15.1 — UC16).
 * Ràng buộc UNIQUE (employer_user_id, student_id) ngăn lưu trùng.
 */

/** Một hồ sơ đã lưu kèm thẻ ứng viên (BR09 — không lộ thông tin liên hệ). */
export interface SavedCandidateDto {
  id: number;
  candidate: CandidateListItemDto;
  savedAt: string;
}

/** Bộ lọc danh sách hồ sơ đã lưu (tìm theo tên ứng viên) và phân trang. */
export interface SavedCandidateListQuery {
  keyword?: string;
  page: number;
  pageSize: number;
}

/** Kết quả phân trang danh sách hồ sơ đã lưu. */
export interface SavedCandidateListDto {
  items: SavedCandidateDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
