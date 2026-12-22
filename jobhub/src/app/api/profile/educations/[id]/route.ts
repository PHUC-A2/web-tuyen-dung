import { EducationController } from '@/controllers';

/** Cập nhật / xóa một mục học vấn (T04.2). */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return EducationController.update(request, id);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return EducationController.remove(request, id);
}
