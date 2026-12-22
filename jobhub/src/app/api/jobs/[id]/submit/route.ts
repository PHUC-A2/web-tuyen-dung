import { JobController } from '@/controllers';

/** T08.2 — gửi duyệt tin: DRAFT/REJECTED → PENDING_APPROVAL. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return JobController.submit(request, id);
}
