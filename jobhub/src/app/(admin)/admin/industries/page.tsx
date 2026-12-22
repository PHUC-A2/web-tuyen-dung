import { AdminCategoryListSection } from '@/components/admin/AdminCategoryListSection';
import { validateAdminCatalogListQuery } from '@/lib/validation';
import { AdminCategoryService } from '@/services';

/** Trang quản lý danh mục Lĩnh vực hoạt động (T18.2 / UC23). */
export default async function AdminIndustriesPage({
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

  const query = validateAdminCatalogListQuery(params);
  const result = await AdminCategoryService.list('industries', query);

  return <AdminCategoryListSection type="industries" initial={result} query={query} />;
}
