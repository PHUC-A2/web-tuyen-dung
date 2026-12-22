import { AdminStatisticsController } from '@/controllers';

/**
 * Thống kê tổng quan khu vực quản trị (T20.1 — UC26):
 * - GET: số liệu sinh viên/doanh nghiệp/tin tuyển dụng/đơn ứng tuyển theo khoảng thời gian.
 */
export async function GET(request: Request) {
  return AdminStatisticsController.get(request);
}
