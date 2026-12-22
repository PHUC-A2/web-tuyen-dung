import { ApplicationController } from '@/controllers';

/**
 * Cập nhật trạng thái đơn ứng tuyển (T14.3 — UC15):
 * - PUT: nhà tuyển dụng chuyển trạng thái đơn thuộc tin mình sở hữu (BR03, BR12).
 */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ApplicationController.updateStatus(request, id);
}
