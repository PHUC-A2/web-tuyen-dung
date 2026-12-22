import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { validateAdminCompanyListQuery } from '@/lib/validation';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { AdminCompanyService } from '@/services';

/**
 * Controller quản trị xác minh doanh nghiệp (T17.2 — UC21). Chỉ vai trò ADMIN truy cập.
 * - `GET /api/admin/companies` — danh sách + lọc theo trạng thái xác minh.
 * - `POST /api/admin/companies/[id]/verify` — duyệt hoặc từ chối xác minh.
 * - `POST /api/admin/companies/[id]/lock` — khóa doanh nghiệp.
 * - `POST /api/admin/companies/[id]/unlock` — mở khóa doanh nghiệp.
 */
export class AdminCompanyController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const query = validateAdminCompanyListQuery(new URL(request.url).searchParams);
      const result = await AdminCompanyService.list(query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async verify(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const companyId = parsePositiveId(id, 'Không tìm thấy hồ sơ doanh nghiệp.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const detail = await AdminCompanyService.verify(auth.user.id, companyId, body, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async lock(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const companyId = parsePositiveId(id, 'Không tìm thấy hồ sơ doanh nghiệp.');
      const detail = await AdminCompanyService.lock(auth.user.id, companyId, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async unlock(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const companyId = parsePositiveId(id, 'Không tìm thấy hồ sơ doanh nghiệp.');
      const detail = await AdminCompanyService.unlock(auth.user.id, companyId, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
