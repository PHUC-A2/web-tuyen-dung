import { NotificationController } from '@/controllers';

/** Đánh dấu tất cả thông báo là đã đọc (T16.2 / UC19). */
export async function PUT(request: Request) {
  return NotificationController.markAllRead(request);
}
