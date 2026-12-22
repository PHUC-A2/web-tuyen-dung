import type { NextResponse } from 'next/server';
import { ApiError, assertTrustedOrigin, jsonOk, readJsonBody, toErrorResponse } from '@/lib/http';
import { validateJobListQuery } from '@/lib/validation';
import { applyAuthCookies, requestContext, requireRole } from '@/middleware';
import { JobService } from '@/services';

/**
 * Controller tin tuyển dụng:
 * - T08 (UC08): nhà tuyển dụng — GET (scope=managed)/POST `/api/jobs`,
 *   GET/PUT/DELETE `/api/jobs/[id]`, POST `/api/jobs/[id]/submit`, POST `/api/jobs/[id]/close`.
 * - T09 (UC09/UC13): công khai — GET `/api/jobs` (danh sách có lọc),
 *   GET `/api/jobs/[slug]` (chi tiết theo slug).
 *
 * Lưu ý: `[id]` và `[slug]` dùng chung một phân đoạn động; tham số dạng số được
 * hiểu là id (quản lý, yêu cầu đăng nhập EMPLOYER), ngược lại là slug công khai.
 */
export class JobController {
  /** GET /api/jobs — danh sách công khai (mặc định) hoặc danh sách quản lý khi `scope=managed`. */
  static async list(request: Request): Promise<NextResponse> {
    try {
      const url = new URL(request.url);
      const query = validateJobListQuery(url.searchParams);

      if (url.searchParams.get('scope') === 'managed') {
        const auth = await requireRole(request, 'EMPLOYER');
        const result = await JobService.listManaged(auth.user.id, query);
        return applyAuthCookies(jsonOk(result), auth);
      }

      const result = await JobService.listPublic(query);
      return jsonOk(result);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/jobs — tạo tin mới (DRAFT). */
  static async create(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const created = await JobService.create(auth.user.id, body, requestContext(request));
      return applyAuthCookies(jsonOk(created, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** GET /api/jobs/[id|slug] — chi tiết quản lý (id số) hoặc chi tiết công khai (slug). */
  static async getDetail(request: Request, idOrSlug: string): Promise<NextResponse> {
    try {
      if (!/^\d+$/.test(idOrSlug)) {
        const detail = await JobService.getPublicBySlug(idOrSlug);
        return jsonOk(detail);
      }

      const auth = await requireRole(request, 'EMPLOYER');
      const detail = await JobService.getManaged(auth.user.id, Number(idOrSlug));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** PUT /api/jobs/[id] — cập nhật tin (DRAFT/REJECTED). */
  static async update(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const jobId = JobController.parseJobId(id);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const updated = await JobService.update(auth.user.id, jobId, body, requestContext(request));
      return applyAuthCookies(jsonOk(updated), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** DELETE /api/jobs/[id] — xóa tin (vật lý hoặc chuyển CLOSED nếu đã phát sinh dữ liệu). */
  static async remove(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const jobId = JobController.parseJobId(id);
      const result = await JobService.remove(auth.user.id, jobId, requestContext(request));
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/jobs/[id]/submit — gửi duyệt (DRAFT/REJECTED → PENDING_APPROVAL). */
  static async submit(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const jobId = JobController.parseJobId(id);
      const detail = await JobService.submit(auth.user.id, jobId, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/jobs/[id]/close — đóng tin (PUBLISHED → CLOSED). */
  static async close(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const jobId = JobController.parseJobId(id);
      const detail = await JobService.close(auth.user.id, jobId, requestContext(request));
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** Tham số đường dẫn của các thao tác quản lý phải là số nguyên dương. */
  private static parseJobId(value: string): number {
    const id = Number.parseInt(value, 10);
    if (!Number.isInteger(id) || id <= 0 || String(id) !== value) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng.');
    }
    return id;
  }
}
