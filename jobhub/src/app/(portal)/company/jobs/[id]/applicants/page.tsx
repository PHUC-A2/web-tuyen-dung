import { notFound, redirect } from 'next/navigation';
import { EmployerApplicationSection } from '@/components/application/EmployerApplicationSection';
import { ApiError } from '@/lib/http';
import { validateApplicationListQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { ApplicationService } from '@/services';
import type { ApplicationStatus } from '@/types/enums';

/**
 * Danh sách ứng viên ứng tuyển vào một tin cụ thể (T14.3 / UC15).
 * Chỉ chủ tin (BR03) mới xem được; tin không thuộc quyền hoặc không tồn tại → 404.
 */
export default async function CompanyJobApplicantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const { id } = await params;
  const jobId = Number(id);
  if (!Number.isInteger(jobId) || jobId <= 0) notFound();

  const raw = await searchParams;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((entry) => search.append(key, entry));
    else if (typeof value === 'string') search.append(key, value);
  }

  const query = validateApplicationListQuery(search);

  let result;
  try {
    result = await ApplicationService.listByJob(auth.user.id, jobId, query);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const highlightRaw = search.get('highlight');
  const highlightId = highlightRaw && Number.isInteger(Number(highlightRaw)) ? Number(highlightRaw) : null;

  return (
    <EmployerApplicationSection
      initial={result}
      status={(query.status as ApplicationStatus | undefined) ?? 'ALL'}
      basePath={`/company/jobs/${jobId}/applicants`}
      highlightId={highlightId}
      heading="Ứng viên của tin tuyển dụng"
    />
  );
}
