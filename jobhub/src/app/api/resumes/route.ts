import { ResumeController } from '@/controllers';

/** CV (T06.1): GET danh sách, POST tạo CV từ hồ sơ. */
export async function GET(request: Request) {
  return ResumeController.list(request);
}

export async function POST(request: Request) {
  return ResumeController.create(request);
}
