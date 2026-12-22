import { WorkPreferenceController } from '@/controllers';

/**
 * Hình thức làm việc mong muốn (T05.4):
 * GET danh sách, PUT thay thế toàn bộ, POST thêm một lựa chọn, DELETE bỏ một lựa chọn.
 */
export async function GET(request: Request) {
  return WorkPreferenceController.list(request);
}

export async function PUT(request: Request) {
  return WorkPreferenceController.replace(request);
}

export async function POST(request: Request) {
  return WorkPreferenceController.add(request);
}

export async function DELETE(request: Request) {
  return WorkPreferenceController.remove(request);
}
