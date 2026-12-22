import { EducationController } from '@/controllers';

/** Quá trình học vấn (T04.2): GET danh sách, POST thêm mới. */
export async function GET(request: Request) {
  return EducationController.list(request);
}

export async function POST(request: Request) {
  return EducationController.create(request);
}
