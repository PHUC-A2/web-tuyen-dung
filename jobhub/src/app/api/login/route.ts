import { AuthController } from '@/controllers';

/** UC02 — Đăng nhập, cấp Access + Refresh JWT qua HttpOnly Cookie. */
export async function POST(request: Request) {
  return AuthController.login(request);
}
