import type { NextResponse } from 'next/server';
import { jsonOk, toErrorResponse } from '@/lib/http';
import { validateAdminStatisticsQuery } from '@/lib/validation';
import { applyAuthCookies, requireRole } from '@/middleware';
import { AdminStatisticsService } from '@/services';

/**
 * Controller dashboard thống kê (T20.1 — UC26). Chỉ vai trò ADMIN truy cập.
 * - `GET /api/admin/statistics` — số liệu tổng hợp theo khoảng thời gian.
 */
export class AdminStatisticsController {
  static async get(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const query = validateAdminStatisticsQuery(new URL(request.url).searchParams);
      const result = await AdminStatisticsService.get(query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
