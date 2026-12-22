import { AdminJobController } from '@/controllers';

/**
 * Danh sách tin tuyển dụng cho admin (T18.1 — UC22):
 * - GET: liệt kê & lọc theo trạng thái (mặc định PENDING_APPROVAL), tìm theo tiêu đề.
 */
export async function GET(request: Request) {
  return AdminJobController.list(request);
}
