import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import {
  validateMatchingCandidateSuggestionQuery,
  validateMatchingSuggestionQuery,
} from '@/lib/validation';
import { applyAuthCookies, requestContext, requireAuth, requireRole } from '@/middleware';
import { MatchingService } from '@/services';

/**
 * Controller Matching (T11 — lõi; T12/T13 — gợi ý):
 * - GET `/api/matching/config` — đọc cấu hình Matching đang áp dụng (trọng số & ngưỡng).
 * - POST `/api/matching/recalculate` — tính lại điểm Matching theo phạm vi (chỉ ADMIN).
 * - GET `/api/matching/jobs` — việc làm gợi ý cho sinh viên đang đăng nhập (T12).
 * - GET `/api/matching/candidates?jobId=` — ứng viên gợi ý cho tin của nhà tuyển dụng (T13).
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

  /** GET /api/matching/jobs — việc làm gợi ý cho sinh viên (T12). */
  static async listJobSuggestions(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const query = validateMatchingSuggestionQuery(new URL(request.url).searchParams);
      const result = await MatchingService.listSuggestedJobs(auth.user.id, query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** GET /api/matching/candidates?jobId= — ứng viên gợi ý cho tin của nhà tuyển dụng (T13). */
  static async listCandidateSuggestions(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'EMPLOYER');
      const values = validateMatchingCandidateSuggestionQuery(new URL(request.url).searchParams);
      const result = await MatchingService.listSuggestedCandidates(auth.user.id, values);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
