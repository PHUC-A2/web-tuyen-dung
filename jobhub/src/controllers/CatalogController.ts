import type { NextResponse } from 'next/server';
import { jsonOk, toErrorResponse } from '@/lib/http';
import { CatalogService } from '@/services';
import { SKILL_CATEGORIES, type SkillCategory } from '@/types/enums';

/**
 * Controller danh mục:
 * - T07.1: lĩnh vực hoạt động cho hồ sơ doanh nghiệp.
 * - T09.1: lĩnh vực & kỹ năng cho bộ lọc việc làm công khai (Client).
 *
 * Các danh mục này chỉ đọc và không chứa dữ liệu nhạy cảm nên được công khai.
 */
export class CatalogController {
  static async listIndustries(): Promise<NextResponse> {
    try {
      const industries = await CatalogService.listIndustries();
      return jsonOk(industries);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** T09.1 — danh sách kỹ năng (lọc theo `category` nếu có) cho bộ lọc việc làm. */
  static async listSkills(request: Request): Promise<NextResponse> {
    try {
      const url = new URL(request.url);
      const raw = (url.searchParams.get('category') ?? '').toUpperCase();
      const category = SKILL_CATEGORIES.includes(raw as SkillCategory)
        ? (raw as SkillCategory)
        : undefined;
      const skills = await CatalogService.listSkills(category);
      return jsonOk(skills);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
