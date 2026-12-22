import { JobController } from '@/controllers';

/** T08.2 — đóng tin: PUBLISHED → CLOSED (không nhận ứng tuyển nữa). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return JobController.close(request, id);
}
