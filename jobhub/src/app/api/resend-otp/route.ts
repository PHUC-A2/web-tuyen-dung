import { AuthController } from '@/controllers';

/** Gửi lại OTP cho xác thực email hoặc đặt lại mật khẩu. */
export async function POST(request: Request) {
  return AuthController.resendOtp(request);
}
