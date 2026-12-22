import type { NextResponse } from 'next/server';
import {
  assertTrustedOrigin,
  jsonOk,
  parsePositiveId,
  readJsonBody,
  toErrorResponse,
} from '@/lib/http';
import { validateApplicationListQuery } from '@/lib/validation';
import { applyAuthCookies, requireRole } from '@/middleware';
import { ApplicationService } from '@/services';

/**
 * Controller ứng tuyển (T14 — UC14/UC15).
 * - `GET /api/applications` — sinh viên xem đơn của mình; `?scope=managed` cho nhà tuyển dụng.
 * - `POST /api/applications` — sinh viên ứng tuyển.
 * - `GET /api/applications/[id]` — chi tiết đơn (chủ đơn hoặc chủ tin).
 * - `POST /api/applications/[id]/withdraw` — sinh viên rút đơn.
 * - `PUT /api/applications/[id]/status` — nhà tuyển dụng chuyển trạng thái.
 * - `GET /api/jobs/[id]/applications` — nhà tuyển dụng xem ứng viên của một tin (BR03).
 */
export class ApplicationController {
  /** GET /api/applications — danh sách đơn của sinh viên hoặc của nhà tuyển dụng (`scope=managed`). */
  static async list(request: Request): Promise<NextResponse> {
    try {
      const url = new URL(request.url);
      const query = validateApplicationListQuery(url.searchParams);

      if (url.searchParams.get('scope') === 'managed') {
        const auth = await requireRole(request, 'EMPLOYER');
        const result = await ApplicationService.listManaged(auth.user.id, query);
        return applyAuthCookies(jsonOk(result), auth);
      }

      const auth = await requireRole(request, 'STUDENT');
      const result = await ApplicationService.listMine(auth.user.id, query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/applications — sinh viên ứng tuyển vào một tin. */
  static async create(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const created = await ApplicationService.apply(auth.user.id, body);
      return applyAuthCookies(jsonOk(created, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** GET /api/applications/[id] — chi tiết đơn kèm lịch sử xử lý. */
  static async getDetail(request: Request, id: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, ['STUDENT', 'EMPLOYER']);
      const applicationId = parsePositiveId(id, 'Không tìm thấy đơn ứng tuyển.');
      const detail = await ApplicationService.getDetail(auth.user.id, auth.user.role, applicationId);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/applications/[id]/withdraw — sinh viên rút đơn ứng tuyển. */
  static async withdraw(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const applicationId = parsePositiveId(id, 'Không tìm thấy đơn ứng tuyển.');
      const result = await ApplicationService.withdraw(auth.user.id, applicationId);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** PUT /api/applications/[id]/status — nhà tuyển dụng chuyển trạng thái đơn. */
  static async updateStatus(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const applicationId = parsePositiveId(id, 'Không tìm thấy đơn ứng tuyển.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await ApplicationService.updateStatus(auth.user.id, applicationId, body);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** GET /api/jobs/[id]/applications — nhà tuyển dụng xem ứng viên của tin thuộc quyền (BR03). */
  static async listByJob(request: Request, id: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'EMPLOYER');
      const jobId = parsePositiveId(id, 'Không tìm thấy tin tuyển dụng.');
      const query = validateApplicationListQuery(new URL(request.url).searchParams);
      const result = await ApplicationService.listByJob(auth.user.id, jobId, query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
