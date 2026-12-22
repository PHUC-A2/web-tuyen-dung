import { redirect } from 'next/navigation';
import { EmployerApplicationSection } from '@/components/application/EmployerApplicationSection';
import { ApiError } from '@/lib/http';
import { validateApplicationListQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { ApplicationService } from '@/services';
import type { EmployerApplicationListDto } from '@/types/application';
import type { ApplicationStatus } from '@/types/enums';

/** Trang quản lý ứng viên & trạng thái đơn ứng tuyển của nhà tuyển dụng (T14.3 / UC15). */
export default async function CompanyApplicationsPage({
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

  const query = validateApplicationListQuery(params);

  let result: EmployerApplicationListDto | null = null;
  try {
    result = await ApplicationService.listManaged(auth.user.id, query);
  } catch (error) {
    // Chưa có hồ sơ doanh nghiệp → hiển thị hướng dẫn tạo hồ sơ thay vì trang lỗi.
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }

  const highlightRaw = params.get('highlight');
  const highlightId = highlightRaw && Number.isInteger(Number(highlightRaw)) ? Number(highlightRaw) : null;

  return (
    <EmployerApplicationSection
      initial={result}
      status={(query.status as ApplicationStatus | undefined) ?? 'ALL'}
      basePath="/company/applications"
      highlightId={highlightId}
      heading="Ứng viên ứng tuyển"
    />
  );
}
