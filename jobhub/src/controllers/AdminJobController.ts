import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { validateAdminJobListQuery } from '@/lib/validation';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { AdminJobService } from '@/services';

/**
 * Controller quản trị kiểm duyệt tin tuyển dụng (T18.1 — UC22). Chỉ vai trò ADMIN truy cập.
 * - `GET /api/admin/jobs` — danh sách + lọc theo trạng thái.
 * - `POST /api/admin/jobs/[id]/moderate` — duyệt hoặc từ chối tin.
 */
export class AdminJobController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const query = validateAdminJobListQuery(new URL(request.url).searchParams);
      const result = await AdminJobService.list(query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async moderate(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const jobId = parsePositiveId(id, 'Không tìm thấy tin tuyển dụng.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const detail = await AdminJobService.moderate(auth.user.id, jobId, body, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
