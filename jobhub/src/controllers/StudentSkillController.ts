import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { applyAuthCookies, requireRole } from '@/middleware';
import { StudentSkillService } from '@/services';

/** Controller kỹ năng của sinh viên (T05.1) — CRUD `/api/profile/skills`. */
export class StudentSkillController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const items = await StudentSkillService.list(auth.user.id);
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
      const created = await StudentSkillService.create(auth.user.id, body);
      return applyAuthCookies(jsonOk(created, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async update(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const recordId = parsePositiveId(id, 'Không tìm thấy kỹ năng.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const updated = await StudentSkillService.update(auth.user.id, recordId, body);
      return applyAuthCookies(jsonOk(updated), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async remove(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const recordId = parsePositiveId(id, 'Không tìm thấy kỹ năng.');
      await StudentSkillService.remove(auth.user.id, recordId);
      return applyAuthCookies(jsonOk({ deleted: true }), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
