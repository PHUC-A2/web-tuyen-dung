import type { NextResponse } from 'next/server';
import { assertTrustedOrigin, jsonOk, parsePositiveId, toErrorResponse } from '@/lib/http';
import { validateNotificationListQuery } from '@/lib/validation';
import { applyAuthCookies, requireRole } from '@/middleware';
import { NotificationService } from '@/services';

/**
 * Controller thông báo (T16 — UC19):
 * - `GET /api/notifications` — danh sách thông báo của người dùng kèm số chưa đọc.
 * - `PUT /api/notifications/[id]/read` — đánh dấu một thông báo đã đọc.
 * - `PUT /api/notifications/read-all` — đánh dấu tất cả đã đọc.
 */
export class NotificationController {
  /** GET /api/notifications — danh sách thông báo (lọc `isRead`, phân trang). */
  static async list(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireRole(request, ['STUDENT', 'EMPLOYER', 'ADMIN']);
      const query = validateNotificationListQuery(new URL(request.url).searchParams);
      const result = await NotificationService.listMine(auth.user.id, query);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** PUT /api/notifications/[id]/read — đánh dấu một thông báo đã đọc. */
  static async markRead(request: Request, id: string): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, ['STUDENT', 'EMPLOYER', 'ADMIN']);
      const notificationId = parsePositiveId(id, 'Không tìm thấy thông báo.');
      const result = await NotificationService.markRead(auth.user.id, notificationId);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** PUT /api/notifications/read-all — đánh dấu tất cả thông báo là đã đọc. */
  static async markAllRead(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireRole(request, ['STUDENT', 'EMPLOYER', 'ADMIN']);
      const result = await NotificationService.markAllRead(auth.user.id);
      return applyAuthCookies(jsonOk(result), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
