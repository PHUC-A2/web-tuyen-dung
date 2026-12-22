import { AdminJobController } from '@/controllers';

/**
 * Kiểm duyệt tin tuyển dụng (T18.1 — UC22):
 * - POST: duyệt (PUBLISHED) hoặc từ chối (REJECTED + lý do).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminJobController.moderate(request, id);
}
