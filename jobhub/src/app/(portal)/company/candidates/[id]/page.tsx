import { notFound } from 'next/navigation';
import { CandidateDetailSection } from '@/components/candidate/CandidateDetailSection';
import { ApiError } from '@/lib/http';
import { CandidateService } from '@/services';

/** Trang chi tiết hồ sơ ứng viên cho nhà tuyển dụng (T10.2 / UC10). */
export default async function CompanyCandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);

  if (!Number.isInteger(userId) || userId <= 0) notFound();

  let candidate;
  try {
    candidate = await CandidateService.getDetail(userId);
  } catch (error) {
    // Hồ sơ ngoài phạm vi hiển thị (BR09) hoặc không tồn tại → 404.
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return <CandidateDetailSection candidate={candidate} />;
}
