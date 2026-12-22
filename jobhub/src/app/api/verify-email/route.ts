import { AuthController } from '@/controllers';

/** UC01 — Xác thực email bằng OTP, chuyển tài khoản sang ACTIVE. */
export async function POST(request: Request) {
  return AuthController.verifyEmail(request);
}
