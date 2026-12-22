import { notFound, redirect } from 'next/navigation';
import { ResumeDetailSection } from '@/components/cv/ResumeDetailSection';
import { ApiError } from '@/lib/http';
import { getServerAuthContext } from '@/middleware';
import { ResumeService } from '@/services';
import type { ResumeDto } from '@/types/resume';

/** Chi tiết một CV (T06.1–T06.3): xem trước, xuất PDF và xác nhận dữ liệu trích xuất. */
export default async function ResumeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const { id } = await params;
  const resumeId = Number.parseInt(id, 10);
  if (!Number.isInteger(resumeId) || resumeId <= 0) notFound();

  let resume: ResumeDto;
  try {
    resume = await ResumeService.getDetail(auth.user.id, resumeId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return <ResumeDetailSection initial={resume} />;
}
