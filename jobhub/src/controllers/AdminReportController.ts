import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { validateAdminReportListQuery } from '@/lib/validation';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { AdminReportService } from '@/services';

/**
 * Controller quản trị báo cáo vi phạm (T19.2 — UC25). Chỉ vai trò ADMIN truy cập.
 * - `GET /api/admin/reports` — danh sách + lọc theo trạng thái/loại đối tượng.
 * - `GET /api/admin/reports/[id]` — chi tiết báo cáo & đối tượng bị báo cáo.
 * - `PUT /api/admin/reports/[id]` — xử lý RESOLVED/REJECTED kèm ghi chú.
 */
export class AdminReportController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const query = validateAdminReportListQuery(new URL(request.url).searchParams);
      const result = await AdminReportService.list(query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async getDetail(request: Request, id: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const reportId = parsePositiveId(id, 'Không tìm thấy báo cáo vi phạm.');
      const detail = await AdminReportService.getDetail(reportId);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async handle(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const reportId = parsePositiveId(id, 'Không tìm thấy báo cáo vi phạm.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const detail = await AdminReportService.handle(auth.user.id, reportId, body, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
