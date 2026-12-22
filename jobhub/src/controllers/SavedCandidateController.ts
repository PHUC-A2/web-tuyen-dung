import type { NextResponse } from 'next/server';
import { ApiError, assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import {
  hasErrors,
  validateSavedCandidateInput,
  validateSavedCandidateListQuery,
} from '@/lib/validation';
import { applyAuthCookies, requireRole } from '@/middleware';
import { SavedCandidateService } from '@/services';

/**
 * Controller hồ sơ tiềm năng (T15.1 — UC16): chỉ dành cho nhà tuyển dụng.
 * - GET `/api/saved-candidates` — danh sách hồ sơ đã lưu (lọc theo tên, phân trang).
 * - POST `/api/saved-candidates` — lưu hồ sơ sinh viên.
 * - DELETE `/api/saved-candidates?studentId=` — bỏ lưu hồ sơ.
 */
export class SavedCandidateController {
  /** GET /api/saved-candidates — danh sách hồ sơ đã lưu. */
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'EMPLOYER');
      const query = validateSavedCandidateListQuery(new URL(request.url).searchParams);
      const result = await SavedCandidateService.list(auth.user.id, query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/saved-candidates — lưu hồ sơ sinh viên (chống trùng, BR09). */
  static async create(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const saved = await SavedCandidateService.save(auth.user.id, body);
      return applyAuthCookies(jsonOk(saved, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** DELETE /api/saved-candidates?studentId= — bỏ lưu hồ sơ. */
  static async remove(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const studentId = new URL(request.url).searchParams.get('studentId');
      const { values, errors } = validateSavedCandidateInput({ studentId });
      if (hasErrors(errors)) {
        throw new ApiError(422, 'Dữ liệu không hợp lệ.', errors);
      }
      await SavedCandidateService.unsave(auth.user.id, values.studentId as number);
      return applyAuthCookies(jsonOk({ removed: true }), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
