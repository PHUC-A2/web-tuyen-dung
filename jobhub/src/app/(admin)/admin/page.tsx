import { AdminDashboardSection } from '@/components/admin/AdminDashboardSection';
import { validateAdminStatisticsQuery } from '@/lib/validation';
import { AdminStatisticsService } from '@/services';

/** Trang bảng điều khiển Admin — thống kê tổng quan (T20.1 / UC26). */
export default async function AdminDashboardPage({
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

  const query = validateAdminStatisticsQuery(params);
  const result = await AdminStatisticsService.get(query);

  return <AdminDashboardSection key={`${query.from}-${query.to}`} initial={result} query={query} />;
}
