import { AdminJobListSection } from '@/components/admin/AdminJobListSection';
import { validateAdminJobListQuery } from '@/lib/validation';
import { AdminJobService } from '@/services';

/** Trang kiểm duyệt tin tuyển dụng (T18.1 / UC22). */
export default async function AdminJobsPage({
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

  const query = validateAdminJobListQuery(params);
  const result = await AdminJobService.list(query);

  return <AdminJobListSection initial={result} query={query} />;
}
