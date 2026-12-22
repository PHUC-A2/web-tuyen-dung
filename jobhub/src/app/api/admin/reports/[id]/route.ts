import { AdminReportController } from '@/controllers';

/**
 * Chi tiết & xử lý báo cáo vi phạm (T19.2 — UC25):
 * - GET: chi tiết báo cáo kèm đối tượng bị báo cáo.
 * - PUT: xử lý RESOLVED/REJECTED kèm ghi chú.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminReportController.getDetail(request, id);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminReportController.handle(request, id);
}
