import { AdminUserController } from '@/controllers';

/**
 * Khóa tài khoản người dùng (T17.1 — UC20):
 * - POST: chuyển trạng thái sang LOCKED và thu hồi toàn bộ phiên.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminUserController.lock(request, id);
}
