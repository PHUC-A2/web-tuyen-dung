import type { NextResponse } from 'next/server';
import { ApiError, assertTrustedOrigin, jsonOk, parsePositiveId, readJsonBody, toErrorResponse } from '@/lib/http';
import { applyAuthCookies, requireRole } from '@/middleware';
import { ResumeAnalysisService, ResumeService } from '@/services';

/**
 * Controller CV (T06 — UC05/UC06):
 * - T06.1: CV Builder (CRUD, xuất PDF) — `/api/resumes`.
 * - T06.2: Tải lên & trích xuất — `/api/resumes/upload`, `/api/resumes/[id]/analyze`.
 * - T06.3: Xem & xác nhận dữ liệu trích xuất — `/api/resumes/[id]/analysis`, `/api/resumes/[id]/confirm`.
 */
export class ResumeController {
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const items = await ResumeService.list(auth.user.id);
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
      const created = await ResumeService.create(auth.user.id, body);
      return applyAuthCookies(jsonOk(created, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async getDetail(request: Request, id: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const resumeId = parsePositiveId(id, 'Không tìm thấy CV.');
      const detail = await ResumeService.getDetail(auth.user.id, resumeId);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async update(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const resumeId = parsePositiveId(id, 'Không tìm thấy CV.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const updated = await ResumeService.update(auth.user.id, resumeId, body);
      return applyAuthCookies(jsonOk(updated), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async remove(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const resumeId = parsePositiveId(id, 'Không tìm thấy CV.');
      await ResumeService.remove(auth.user.id, resumeId);
      return applyAuthCookies(jsonOk({ deleted: true }), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** T06.1 — xuất PDF cho một CV và trả về chi tiết kèm `generatedFileUrl`. */
  static async exportPdf(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const resumeId = parsePositiveId(id, 'Không tìm thấy CV.');
      const detail = await ResumeService.exportPdf(auth.user.id, resumeId);
      return applyAuthCookies(jsonOk(detail), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** T06.2 — tải CV lên (multipart), lưu tệp và chạy phân tích trích xuất. */
  static async upload(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');

      const form = await request.formData();
      const file = form.get('file');
      if (!(file instanceof File) || file.size === 0) {
        throw new ApiError(422, 'Vui lòng chọn tệp CV để tải lên.', {
          file: 'Chưa chọn tệp CV.',
        });
      }

      const result = await ResumeAnalysisService.upload(auth.user.id, file);
      return applyAuthCookies(jsonOk(result, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** T06.2 — chạy lại phân tích trích xuất cho CV đã tải lên. */
  static async analyze(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const resumeId = parsePositiveId(id, 'Không tìm thấy CV.');
      const analysis = await ResumeAnalysisService.analyze(auth.user.id, resumeId);
      return applyAuthCookies(jsonOk(analysis), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** T06.3 — lấy bản phân tích mới nhất của CV. */
  static async getAnalysis(request: Request, id: string): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, 'STUDENT');
      const resumeId = parsePositiveId(id, 'Không tìm thấy CV.');
      const analysis = await ResumeAnalysisService.getAnalysis(auth.user.id, resumeId);
      return applyAuthCookies(jsonOk(analysis), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** T06.3 (BR06) — xác nhận dữ liệu trích xuất và ghi vào hồ sơ sinh viên. */
  static async confirm(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const resumeId = parsePositiveId(id, 'Không tìm thấy CV.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await ResumeAnalysisService.confirm(auth.user.id, resumeId, body);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
