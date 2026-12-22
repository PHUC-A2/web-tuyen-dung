import { AdminReportListSection } from '@/components/admin/AdminReportListSection';
import { validateAdminReportListQuery } from '@/lib/validation';
import { AdminReportService } from '@/services';

/** Trang quản lý báo cáo vi phạm (T19.2 / UC25). */
export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((entry) => params.append(key, entry));
    else if (typeof value === 'string') params.append(key, value);
  }

  const query = validateAdminReportListQuery(params);
  const result = await AdminReportService.list(query);

  return <AdminReportListSection initial={result} query={query} />;
}
