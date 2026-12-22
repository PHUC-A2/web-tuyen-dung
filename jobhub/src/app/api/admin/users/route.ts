import { AdminUserController } from '@/controllers';

/**
 * Danh sách tài khoản người dùng (T17.1 — UC20):
 * - GET: admin liệt kê & lọc/tìm kiếm người dùng.
 */
export async function GET(request: Request) {
  return AdminUserController.list(request);
}
