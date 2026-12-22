import { AdminAuditLogController } from '@/controllers';

/**
 * Nhật ký hoạt động (T20.2 — UC26, BR13):
 * - GET: danh sách nhật ký & lọc theo người thực hiện/hành động/đối tượng/thời gian.
 */
export async function GET(request: Request) {
  return AdminAuditLogController.list(request);
}
