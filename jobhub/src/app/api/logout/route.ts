import { AuthController } from '@/controllers';

/** Đăng xuất thiết bị hiện tại: thu hồi phiên và xóa cookie. */
export async function POST(request: Request) {
  return AuthController.logout(request);
}
