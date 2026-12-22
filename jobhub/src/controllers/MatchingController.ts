import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import { applyAuthCookies, requestContext, requireAuth, requireRole } from '@/middleware';
import { MatchingService } from '@/services';

/**
 * Controller lõi Matching (T11 — UC11/UC12 phần lõi):
 * - GET `/api/matching/config` — đọc cấu hình Matching đang áp dụng (trọng số & ngưỡng).
 * - POST `/api/matching/recalculate` — tính lại điểm Matching theo phạm vi (chỉ ADMIN).
 *
 * Điểm Matching phản ánh mức tương đồng sinh viên – tin tuyển dụng, không phải xác suất trúng tuyển.
 */
export class MatchingController {
  /** GET /api/matching/config — cấu hình đang áp dụng (yêu cầu đăng nhập). */
  static async getConfig(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireAuth(request);
      const config = await MatchingService.getConfig();
      return applyAuthCookies(jsonOk(config), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/matching/recalculate — tính lại điểm hàng loạt (chỉ ADMIN điều phối). */
  static async recalculate(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await MatchingService.recalculate(
        auth.user.id,
        body,
        requestContext(request),
      );
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
