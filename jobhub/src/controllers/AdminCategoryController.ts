import type { NextResponse } from 'next/server';
import {
  ApiError,
  assertTrustedOrigin,
  jsonOk,
  parsePositiveId,
  readJsonBody,
  toErrorResponse,
} from '@/lib/http';
import { validateAdminCatalogListQuery, validateCatalogTypeParam } from '@/lib/validation';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { AdminCategoryService } from '@/services';
import type { CatalogType } from '@/types/catalog';

/**
 * Controller quản trị danh mục dùng chung (T18.2 — UC23). Chỉ vai trò ADMIN truy cập.
 * `[type]` = `universities | majors | skills | industries`.
 * - `GET/POST /api/admin/categories/[type]`
 * - `PUT/DELETE /api/admin/categories/[type]/[id]`
 */
export class AdminCategoryController {
  /** Xác định loại danh mục hợp lệ từ tham số đường dẫn; ném 404 khi không hợp lệ. */
  private static requireType(type: string): CatalogType {
    const parsed = validateCatalogTypeParam(type);
    if (!parsed) {
      throw new ApiError(404, 'Danh mục không tồn tại.');
    }
    return parsed;
  }

  static async list(request: Request, type: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'ADMIN');
      const catalogType = AdminCategoryController.requireType(type);
      const query = validateAdminCatalogListQuery(new URL(request.url).searchParams);
      const result = await AdminCategoryService.list(catalogType, query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async create(request: Request, type: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const catalogType = AdminCategoryController.requireType(type);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const item = await AdminCategoryService.create(catalogType, body, auth.user.id, requestContext(request));
      return applyAuthCookies(jsonOk(item, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async update(request: Request, type: string, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const catalogType = AdminCategoryController.requireType(type);
      const itemId = parsePositiveId(id, 'Không tìm thấy mục danh mục.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const item = await AdminCategoryService.update(catalogType, itemId, body, auth.user.id, requestContext(request));
      return applyAuthCookies(jsonOk(item), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async remove(request: Request, type: string, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'ADMIN');
      const catalogType = AdminCategoryController.requireType(type);
      const itemId = parsePositiveId(id, 'Không tìm thấy mục danh mục.');
      const result = await AdminCategoryService.remove(catalogType, itemId, auth.user.id, requestContext(request));
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
