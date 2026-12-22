import { ResumeController } from '@/controllers';

/** Chạy lại phân tích trích xuất CV (T06.2): POST không cần body. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ResumeController.analyze(request, id);
}
