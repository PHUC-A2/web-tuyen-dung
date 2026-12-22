import { NotificationController } from '@/controllers';

/** Đánh dấu một thông báo là đã đọc (T16.2 / UC19). */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NotificationController.markRead(request, id);
}
