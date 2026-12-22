import { StudentSkillController } from '@/controllers';

/** Kỹ năng của sinh viên (T05.1): GET danh sách, POST thêm mới. */
export async function GET(request: Request) {
  return StudentSkillController.list(request);
}

export async function POST(request: Request) {
  return StudentSkillController.create(request);
}
