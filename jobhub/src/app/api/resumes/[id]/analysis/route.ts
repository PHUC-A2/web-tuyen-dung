import { ResumeController } from '@/controllers';

/** Bản phân tích mới nhất của CV (T06.3): GET. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ResumeController.getAnalysis(request, id);
}
