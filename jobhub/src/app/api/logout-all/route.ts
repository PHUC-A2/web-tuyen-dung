import { AuthController } from '@/controllers';

/** Đăng xuất tất cả thiết bị: thu hồi toàn bộ phiên của người dùng. */
export async function POST(request: Request) {
  return AuthController.logoutAll(request);
}
