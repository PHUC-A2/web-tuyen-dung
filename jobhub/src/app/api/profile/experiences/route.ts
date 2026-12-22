import { ExperienceController } from '@/controllers';

/** Kinh nghiệm làm việc (T05.2): GET danh sách, POST thêm mới. */
export async function GET(request: Request) {
  return ExperienceController.list(request);
}

export async function POST(request: Request) {
  return ExperienceController.create(request);
}
