import { ApplicationController } from '@/controllers';

/**
 * Danh sách & tạo đơn ứng tuyển (T14 — UC14):
 * - GET: sinh viên xem đơn của mình; `?scope=managed` trả danh sách cho nhà tuyển dụng.
 * - POST: sinh viên ứng tuyển vào một tin đang nhận (BR04/BR05).
 */
export async function GET(request: Request) {
  return ApplicationController.list(request);
}

export async function POST(request: Request) {
  return ApplicationController.create(request);
}
