import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { applyAuthCookies, requireRole } from '@/middleware';
import { ExperienceService } from '@/services';

/** Controller kinh nghiệm làm việc (T05.2) — CRUD `/api/profile/experiences`. */
export class ExperienceController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const items = await ExperienceService.list(auth.user.id);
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
      const created = await ExperienceService.create(auth.user.id, body);
      return applyAuthCookies(jsonOk(created, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async update(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const recordId = parsePositiveId(id, 'Không tìm thấy kinh nghiệm làm việc.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const updated = await ExperienceService.update(auth.user.id, recordId, body);
      return applyAuthCookies(jsonOk(updated), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async remove(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const recordId = parsePositiveId(id, 'Không tìm thấy kinh nghiệm làm việc.');
      await ExperienceService.remove(auth.user.id, recordId);
      return applyAuthCookies(jsonOk({ deleted: true }), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
