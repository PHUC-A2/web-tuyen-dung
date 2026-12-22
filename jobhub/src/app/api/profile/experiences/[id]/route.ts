import { ExperienceController } from '@/controllers';

/** Cập nhật / xóa một kinh nghiệm làm việc (T05.2). */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ExperienceController.update(request, id);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ExperienceController.remove(request, id);
}
