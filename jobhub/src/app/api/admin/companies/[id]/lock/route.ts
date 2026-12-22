import { AdminCompanyController } from '@/controllers';

/**
 * Khóa doanh nghiệp (T17.2 — UC21):
 * - POST: chuyển trạng thái sang LOCKED, dừng mọi hoạt động liên quan công ty.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminCompanyController.lock(request, id);
}
