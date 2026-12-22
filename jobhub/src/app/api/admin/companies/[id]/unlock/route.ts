import { AdminCompanyController } from '@/controllers';

/**
 * Mở khóa doanh nghiệp (T17.2 — UC21):
 * - POST: chuyển trạng thái về ACTIVE, khôi phục hoạt động bình thường.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return AdminCompanyController.unlock(request, id);
}
