import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { validateAdminUserListQuery } from '@/lib/validation';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { AdminUserService } from '@/services';

/**
 * Controller quản trị tài khoản người dùng (T17.1 — UC20). Chỉ vai trò ADMIN truy cập.
 * - `GET /api/admin/users` — danh sách + lọc/tìm kiếm.
 * - `GET /api/admin/users/[id]` — chi tiết tài khoản.
 * - `PUT /api/admin/users/[id]` — cập nhật thông tin được phép.
 * - `POST /api/admin/users/[id]/lock` — khóa tài khoản.
 * - `POST /api/admin/users/[id]/unlock` — mở khóa tài khoản.
 */
export class AdminUserController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const query = validateAdminUserListQuery(new URL(request.url).searchParams);
      const result = await AdminUserService.list(query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async getDetail(request: Request, id: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const userId = parsePositiveId(id, 'Không tìm thấy tài khoản người dùng.');
      const detail = await AdminUserService.getDetail(userId);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async update(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const userId = parsePositiveId(id, 'Không tìm thấy tài khoản người dùng.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const detail = await AdminUserService.update(auth.user.id, userId, body, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async lock(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const userId = parsePositiveId(id, 'Không tìm thấy tài khoản người dùng.');
      const detail = await AdminUserService.lock(auth.user.id, userId, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async unlock(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const userId = parsePositiveId(id, 'Không tìm thấy tài khoản người dùng.');
      const detail = await AdminUserService.unlock(auth.user.id, userId, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
