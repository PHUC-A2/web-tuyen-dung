import { ProjectController } from '@/controllers';

/** Dự án & Portfolio (T05.3): GET danh sách, POST thêm mới. */
export async function GET(request: Request) {
  return ProjectController.list(request);
}

export async function POST(request: Request) {
  return ProjectController.create(request);
}
