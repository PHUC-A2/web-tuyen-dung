import { ResumeController } from '@/controllers';

/** Xuất PDF cho CV (T06.1): POST không cần body. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ResumeController.exportPdf(request, id);
}
