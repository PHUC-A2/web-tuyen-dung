import { ResumeController } from '@/controllers';

/** Chi tiết một CV (T06.1): GET xem, PUT cập nhật (kể cả đặt mặc định), DELETE ẩn CV. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ResumeController.getDetail(request, id);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ResumeController.update(request, id);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ResumeController.remove(request, id);
}
