import { AdminUserController } from '@/controllers';

/**
 * Mở khóa tài khoản người dùng (T17.1 — UC20):
 * - POST: chuyển trạng thái từ LOCKED về ACTIVE.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminUserController.unlock(request, id);
}
