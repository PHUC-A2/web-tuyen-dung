import { redirect } from 'next/navigation';
import { MatchingJobPickerSection } from '@/components/matching/MatchingJobPickerSection';
import { ApiError } from '@/lib/http';
import { getServerAuthContext } from '@/middleware';
import { JobService } from '@/services';
import type { JobListItemDto } from '@/types/job';

/** Trang chọn tin tuyển dụng để xem gợi ý ứng viên (T13.1 / UC12). */
export default async function CompanyMatchingPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  let jobs: JobListItemDto[] = [];
  try {
    const result = await JobService.listManaged(auth.user.id, {
      status: 'PUBLISHED',
      page: 1,
      pageSize: 50,
    });
    // Chỉ tin còn hạn mới xem được gợi ý (BR04).
    jobs = result.items.filter((job) => !job.isExpired);
  } catch (error) {
    // Chưa có hồ sơ doanh nghiệp → hiển thị hướng dẫn thay vì trang lỗi.
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }

  return <MatchingJobPickerSection jobs={jobs} />;
}
