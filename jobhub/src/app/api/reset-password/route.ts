import { AuthController } from '@/controllers';

/** Đặt lại mật khẩu bằng OTP, sau đó thu hồi toàn bộ phiên cũ. */
export async function POST(request: Request) {
  return AuthController.resetPassword(request);
}
