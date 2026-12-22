import { AdminMatchingController } from '@/controllers';

/**
 * Cấu hình Matching (T19.1 — UC24):
 * - GET: đọc cấu hình đang áp dụng.
 * - POST: lưu cấu hình mới (version mới, vô hiệu hóa bản cũ).
 */
export async function GET(request: Request) {
  return AdminMatchingController.getConfig(request);
}

export async function POST(request: Request) {
  return AdminMatchingController.saveConfig(request);
}
