import { AdminUserController } from '@/controllers';

/**
 * Chi tiết tài khoản người dùng (T17.1 — UC20):
 * - GET: xem chi tiết.
 * - PUT: cập nhật họ tên/số điện thoại.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminUserController.getDetail(request, id);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminUserController.update(request, id);
}
