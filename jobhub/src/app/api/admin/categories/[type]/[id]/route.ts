import { AdminCategoryController } from '@/controllers';

/**
 * Một mục danh mục dùng chung (T18.2 — UC23):
 * - PUT: cập nhật (hoặc ngừng dùng qua `isActive`).
 * - DELETE: xóa khi chưa tham chiếu, ngược lại ngừng dùng.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const { type, id } = await params;
  return AdminCategoryController.update(request, type, id);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const { type, id } = await params;
  return AdminCategoryController.remove(request, type, id);
}
