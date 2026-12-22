import type { NextResponse } from 'next/server';
import { applyAuthCookies, requireRole } from '@/middleware';
import { jsonOk, toErrorResponse } from '@/lib/http';
import { CatalogService } from '@/services';

/**
 * Controller danh mục (T07.1): cấp danh sách lĩnh vực hoạt động cho hồ sơ doanh nghiệp.
 */
export class CatalogController {
  static async listIndustries(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'EMPLOYER');
      const industries = await CatalogService.listIndustries();
      return applyAuthCookies(jsonOk(industries), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
