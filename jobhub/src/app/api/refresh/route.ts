import { AuthController } from '@/controllers';

/** Làm mới phiên: kiểm tra Refresh Token, rotate và cấp token mới. */
export async function POST(request: Request) {
  return AuthController.refresh(request);
}
