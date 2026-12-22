import { notFound } from 'next/navigation';
import { AdminJobDetailSection } from '@/components/admin/AdminJobDetailSection';
import { ApiError } from '@/lib/http';
import { AdminJobService } from '@/services';

/** Trang chi tiết & kiểm duyệt tin tuyển dụng (T18.1 / UC22). */
export default async function AdminJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const jobId = Number(id);

  if (!Number.isInteger(jobId) || jobId <= 0) notFound();

  let job;
  try {
    job = await AdminJobService.getDetail(jobId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return <AdminJobDetailSection job={job} />;
}
