import { AdminReportController } from '@/controllers';

/**
 * Danh sách báo cáo vi phạm (T19.2 — UC25):
 * - GET: liệt kê & lọc theo trạng thái/loại đối tượng.
 */
export async function GET(request: Request) {
  return AdminReportController.list(request);
}
