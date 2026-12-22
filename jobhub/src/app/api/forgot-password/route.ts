import { AuthController } from '@/controllers';

/** Quên mật khẩu: gửi OTP đặt lại mật khẩu (không tiết lộ email có tồn tại hay không). */
export async function POST(request: Request) {
  return AuthController.forgotPassword(request);
}
