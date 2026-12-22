import { ProfileController } from '@/controllers';

/** Hồ sơ cá nhân sinh viên (T04.1): GET thông tin, PUT cập nhật (JSON hoặc multipart kèm avatar). */
export async function GET(request: Request) {
  return ProfileController.get(request);
}

export async function PUT(request: Request) {
  return ProfileController.update(request);
}
