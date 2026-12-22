import { AdminCategoryController } from '@/controllers';

/**
 * Danh mục dùng chung (T18.2 — UC23), `[type]` = universities|majors|skills|industries:
 * - GET: danh sách + lọc trạng thái/từ khóa.
 * - POST: thêm mục danh mục mới.
 */
export async function GET(request: Request, { params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  return AdminCategoryController.list(request, type);
}

export async function POST(request: Request, { params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  return AdminCategoryController.create(request, type);
}
