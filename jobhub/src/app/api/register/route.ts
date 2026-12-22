import { AuthController } from '@/controllers';

/** UC01 — Đăng ký tài khoản (STUDENT/EMPLOYER), gửi OTP xác thực email. */
export async function POST(request: Request) {
  return AuthController.register(request);
}
