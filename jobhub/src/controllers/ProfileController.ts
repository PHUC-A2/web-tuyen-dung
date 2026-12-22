import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import { saveImageUpload } from '@/lib/upload';
import { applyAuthCookies, requireRole } from '@/middleware';
import { ProfileService } from '@/services';

/**
 * Controller hồ sơ cá nhân sinh viên (T04.1):
 * tiếp nhận request, chuẩn hoá dữ liệu (kể cả avatar dạng multipart), gọi Service và trả response.
 */
export class ProfileController {
  static async get(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const detail = await ProfileService.getDetail(auth.user.id);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async update(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const input = await ProfileController.readInput(request);

      const detail = await ProfileService.updateProfile(auth.user.id, input);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** Hỗ trợ cả JSON và multipart/form-data (khi có tệp avatar kèm theo). */
  private static async readInput(request: Request): Promise<Record<string, unknown>> {
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return readJsonBody<Record<string, unknown>>(request);
    }

    const form = await request.formData();
    const input: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (key === 'avatar') continue;
      input[key] = typeof value === 'string' ? value : null;
    }

    const avatar = form.get('avatar');
    if (avatar instanceof File && avatar.size > 0) {
      input.avatarUrl = await saveImageUpload(avatar, 'avatars', { field: 'avatar' });
    }

    return input;
  }
}
