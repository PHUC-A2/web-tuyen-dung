import { AdminCompanyController } from '@/controllers';

/**
 * Xác minh doanh nghiệp (T17.2 — UC21):
 * - POST: duyệt (VERIFIED) hoặc từ chối (REJECTED + lý do).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminCompanyController.verify(request, id);
}
