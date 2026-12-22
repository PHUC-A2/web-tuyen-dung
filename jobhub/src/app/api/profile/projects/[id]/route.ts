import { ProjectController } from '@/controllers';

/** Cập nhật / xóa một dự án (T05.3). */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ProjectController.update(request, id);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ProjectController.remove(request, id);
}
