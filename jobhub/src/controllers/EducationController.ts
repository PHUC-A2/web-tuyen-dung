import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { applyAuthCookies, requireRole } from '@/middleware';
import { EducationService } from '@/services';

/** Controller quá trình học vấn (T04.2) — CRUD `/api/profile/educations`. */
export class EducationController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const items = await EducationService.list(auth.user.id);
      return applyAuthCookies(jsonOk(items), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async create(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const created = await EducationService.create(auth.user.id, body);
      return applyAuthCookies(jsonOk(created, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async update(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const recordId = parsePositiveId(id, 'Không tìm thấy mục học vấn.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const updated = await EducationService.update(auth.user.id, recordId, body);
      return applyAuthCookies(jsonOk(updated), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async remove(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const recordId = parsePositiveId(id, 'Không tìm thấy mục học vấn.');
      await EducationService.remove(auth.user.id, recordId);
      return applyAuthCookies(jsonOk({ deleted: true }), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
