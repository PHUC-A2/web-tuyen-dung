import { ApplicationController } from '@/controllers';

/**
 * Chi tiết đơn ứng tuyển (T14.2/T14.3):
 * - GET: chủ đơn (sinh viên) hoặc chủ tin (nhà tuyển dụng) xem đơn kèm lịch sử xử lý.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ApplicationController.getDetail(request, id);
}
