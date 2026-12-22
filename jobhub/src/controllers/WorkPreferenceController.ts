import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import { applyAuthCookies, requireRole } from '@/middleware';
import { WorkPreferenceService } from '@/services';

/** Controller hình thức làm việc mong muốn (T05.4) — `/api/profile/work-preferences`. */
export class WorkPreferenceController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const items = await WorkPreferenceService.list(auth.user.id);
      return applyAuthCookies(jsonOk(items), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** Thay thế toàn bộ lựa chọn bằng danh sách gửi lên (PUT). */
  static async replace(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const items = await WorkPreferenceService.replaceAll(auth.user.id, body);
      return applyAuthCookies(jsonOk(items), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** Thêm một hình thức làm việc (POST). */
  static async add(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const items = await WorkPreferenceService.add(auth.user.id, body);
      return applyAuthCookies(jsonOk(items, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** Bỏ một hình thức làm việc (DELETE) — nhận `workMode` trong body. */
  static async remove(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const items = await WorkPreferenceService.remove(auth.user.id, body);
      return applyAuthCookies(jsonOk(items), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
