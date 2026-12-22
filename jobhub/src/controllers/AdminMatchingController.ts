import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { MatchingService } from '@/services';

/**
 * Controller quản trị cấu hình Matching (T19.1 — UC24). Chỉ vai trò ADMIN truy cập.
 * - `GET /api/admin/matching-config` — đọc cấu hình đang áp dụng.
 * - `POST /api/admin/matching-config` — lưu cấu hình mới (version mới, vô hiệu hóa bản cũ).
 */
export class AdminMatchingController {
  static async getConfig(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const config = await MatchingService.getConfig();
      return applyAuthCookies(jsonOk(config), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async saveConfig(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const config = await MatchingService.saveConfig(auth.user.id, body, requestContext(request));
      return applyAuthCookies(jsonOk(config), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
