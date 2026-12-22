import { NotificationController } from '@/controllers';

/** Danh sách thông báo của người dùng hiện tại (T16.2 / UC19): GET có lọc & phân trang. */
export async function GET(request: Request) {
  return NotificationController.list(request);
}
