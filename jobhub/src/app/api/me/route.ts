import { AuthController } from '@/controllers';

/** Trả về thông tin người dùng đang đăng nhập (nếu phiên còn hiệu lực). */
export async function GET(request: Request) {
  return AuthController.me(request);
}
