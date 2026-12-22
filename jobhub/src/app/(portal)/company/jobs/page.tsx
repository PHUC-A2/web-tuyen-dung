import { redirect } from 'next/navigation';
import { EmployerJobListSection } from '@/components/job/EmployerJobListSection';
import { ApiError } from '@/lib/http';
import { validateJobListQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { JobService } from '@/services';
import type { JobStatus } from '@/types/enums';
import type { JobListResultDto } from '@/types/job';

/** Danh sách quản lý tin tuyển dụng của nhà tuyển dụng (T08.3 / UC08). */
export default async function CompanyJobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((entry) => params.append(key, entry));
    else if (typeof value === 'string') params.append(key, value);
  }

  const query = validateJobListQuery(params);

  let result: JobListResultDto | null = null;
  try {
    result = await JobService.listManaged(auth.user.id, query);
  } catch (error) {
    // Chưa có hồ sơ doanh nghiệp → hiển thị hướng dẫn tạo hồ sơ thay vì trang lỗi.
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }

  return (
    <EmployerJobListSection initial={result} status={(query.status as JobStatus | undefined) ?? 'ALL'} />
  );
}
