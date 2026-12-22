import type { NextResponse } from 'next/server';
import { jsonOk, toErrorResponse } from '@/lib/http';
import { validateAdminAuditLogListQuery } from '@/lib/validation';
import { applyAuthCookies, requireRole } from '@/middleware';
import { AdminAuditLogService } from '@/services';

/**
 * Controller nhật ký hoạt động (T20.2 — UC26, BR13). Chỉ vai trò ADMIN truy cập.
 * - `GET /api/admin/audit-logs` — danh sách nhật ký + bộ lọc theo người thực hiện/hành động/đối tượng/thời gian.
 */
export class AdminAuditLogController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const query = validateAdminAuditLogListQuery(new URL(request.url).searchParams);
      const result = await AdminAuditLogService.list(query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
