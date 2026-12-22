import { CandidateController } from '@/controllers';

/**
 * Chi tiết hồ sơ ứng viên (T10.2 — UC10):
 * - GET: hồ sơ đầy đủ (học vấn, kỹ năng, kinh nghiệm, dự án) trong phạm vi quyền (BR09).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return CandidateController.getDetail(request, id);
}
