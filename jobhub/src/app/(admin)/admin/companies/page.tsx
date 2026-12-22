import { AdminCompanyListSection } from '@/components/admin/AdminCompanyListSection';
import { validateAdminCompanyListQuery } from '@/lib/validation';
import { AdminCompanyService } from '@/services';

/** Trang xác minh doanh nghiệp (T17.2 / UC21). */
export default async function AdminCompaniesPage({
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

  const query = validateAdminCompanyListQuery(params);
  const result = await AdminCompanyService.list(query);

  return <AdminCompanyListSection initial={result} query={query} />;
}
