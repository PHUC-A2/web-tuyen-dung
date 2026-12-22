import { ApplicationController } from '@/controllers';

/**
 * Danh sách ứng viên của một tin (T14.3 — UC15):
 * - GET: nhà tuyển dụng xem ứng viên của tin thuộc quyền sở hữu (BR03).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ApplicationController.listByJob(request, id);
}
