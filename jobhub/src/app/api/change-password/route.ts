import { AuthController } from '@/controllers';

/** Đổi mật khẩu khi đang đăng nhập (xác thực mật khẩu hiện tại). */
export async function POST(request: Request) {
  return AuthController.changePassword(request);
}
