import type { NextResponse } from 'next/server';
import { jsonOk, parsePositiveId, toErrorResponse } from '@/lib/http';
import { validateCandidateListQuery } from '@/lib/validation';
import { applyAuthCookies, requireRole } from '@/middleware';
import { CandidateService } from '@/services';

/**
 * Controller tìm kiếm & xem hồ sơ sinh viên (T10 — UC10): chỉ dành cho nhà tuyển dụng.
 * - GET `/api/candidates` — danh sách sinh viên có bộ lọc (BR09).
 * - GET `/api/candidates/[id]` — chi tiết hồ sơ trong phạm vi được phép hiển thị.
 */
export class CandidateController {
  /** GET /api/candidates — tìm kiếm & lọc sinh viên, phân trang. */
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'EMPLOYER');
      const query = validateCandidateListQuery(new URL(request.url).searchParams);
      const result = await CandidateService.list(query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** GET /api/candidates/[id] — chi tiết hồ sơ ứng viên theo quyền (BR09). */
  static async getDetail(request: Request, id: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'EMPLOYER');
      const userId = parsePositiveId(id, 'Không tìm thấy hồ sơ ứng viên.');
      const detail = await CandidateService.getDetail(userId);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
