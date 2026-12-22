import { JobController } from '@/controllers';

/**
 * Danh sách & tạo tin tuyển dụng:
 * - GET (T09.1 / T08.3): công khai — danh sách tin có bộ lọc; `?scope=managed` trả danh
 *   sách quản lý của Employer (yêu cầu đăng nhập).
 * - POST (T08.1): tạo tin mới ở trạng thái bản nháp.
 */
export async function GET(request: Request) {
  return JobController.list(request);
}

export async function POST(request: Request) {
  return JobController.create(request);
}
