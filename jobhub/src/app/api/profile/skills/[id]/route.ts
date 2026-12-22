import { StudentSkillController } from '@/controllers';

/** Cập nhật / xóa một kỹ năng (T05.1). */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return StudentSkillController.update(request, id);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return StudentSkillController.remove(request, id);
}
