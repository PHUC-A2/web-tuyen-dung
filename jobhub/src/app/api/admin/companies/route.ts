import { AdminCompanyController } from '@/controllers';

/**
 * Danh sách doanh nghiệp (T17.2 — UC21):
 * - GET: admin liệt kê & lọc theo trạng thái xác minh.
 */
export async function GET(request: Request) {
  return AdminCompanyController.list(request);
}
