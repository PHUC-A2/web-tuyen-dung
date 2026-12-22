import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import { saveImageUpload } from '@/lib/upload';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { CompanyService } from '@/services';

/**
 * Controller hồ sơ doanh nghiệp (T07 — UC07):
 * - T07.1: GET/PUT `/api/company` (JSON hoặc multipart kèm logo).
 * - T07.2: POST `/api/company/verification` gửi yêu cầu xác minh.
 */
export class CompanyController {
  static async get(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'EMPLOYER');
      const detail = await CompanyService.getDetail(auth.user.id);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async save(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const input = await CompanyController.readInput(request);
      const detail = await CompanyService.save(auth.user.id, input);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async submitVerification(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const detail = await CompanyService.submitVerification(auth.user.id, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** Hỗ trợ cả JSON và multipart/form-data (khi có tệp logo kèm theo). */
  private static async readInput(request: Request): Promise<Record<string, unknown>> {
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return readJsonBody<Record<string, unknown>>(request);
    }

    const form = await request.formData();
    const input: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (key === 'logo') continue;
      input[key] = typeof value === 'string' ? value : null;
    }

    const logo = form.get('logo');
    if (logo instanceof File && logo.size > 0) {
      input.logoUrl = await saveImageUpload(logo, 'logos', { field: 'logo' });
    }

    return input;
  }
}
