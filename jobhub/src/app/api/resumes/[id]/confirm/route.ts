import { ResumeController } from '@/controllers';

/** Xác nhận dữ liệu trích xuất & ghi vào hồ sơ (T06.3 / BR06): POST kèm `confirmedData`. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ResumeController.confirm(request, id);
}
