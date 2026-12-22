import type { NextResponse } from 'next/server';
import {
  assertTrustedOrigin,
  jsonOk,
  parsePositiveId,
  readJsonBody,
  toErrorResponse,
} from '@/lib/http';
import { validateInvitationListQuery } from '@/lib/validation';
import { applyAuthCookies, requireRole } from '@/middleware';
import { InvitationService } from '@/services';

/**
 * Controller lời mời ứng tuyển (T15.2/T15.3 — UC17/UC18).
 * - `GET /api/invitations` — sinh viên xem lời mời nhận được; `?scope=sent` cho nhà tuyển dụng.
 * - `POST /api/invitations` — nhà tuyển dụng gửi lời mời (BR10).
 * - `POST /api/invitations/[id]/respond` — sinh viên chấp nhận/từ chối (BR11).
 * - `POST /api/invitations/[id]/cancel` — nhà tuyển dụng thu hồi lời mời.
 */
export class InvitationController {
  /** GET /api/invitations — danh sách lời mời (nhận được hoặc đã gửi). */
  static async list(request: Request): Promise<NextResponse> {
    try {
      const url = new URL(request.url);
      const query = validateInvitationListQuery(url.searchParams);

      if (url.searchParams.get('scope') === 'sent') {
        const auth = await requireRole(request, 'EMPLOYER');
        const result = await InvitationService.listSent(auth.user.id, query);
        return applyAuthCookies(jsonOk(result), auth);
      }

      const auth = await requireRole(request, 'STUDENT');
      const result = await InvitationService.listReceived(auth.user.id, query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/invitations — nhà tuyển dụng gửi lời mời ứng tuyển. */
  static async create(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const created = await InvitationService.create(auth.user.id, body);
      return applyAuthCookies(jsonOk(created, 201), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/invitations/[id]/respond — sinh viên chấp nhận/từ chối lời mời. */
  static async respond(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'STUDENT');
      const invitationId = parsePositiveId(id, 'Không tìm thấy lời mời ứng tuyển.');
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await InvitationService.respond(auth.user.id, invitationId, body);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** POST /api/invitations/[id]/cancel — nhà tuyển dụng thu hồi lời mời đang chờ. */
  static async cancel(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, 'EMPLOYER');
      const invitationId = parsePositiveId(id, 'Không tìm thấy lời mời ứng tuyển.');
      const result = await InvitationService.cancel(auth.user.id, invitationId);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
