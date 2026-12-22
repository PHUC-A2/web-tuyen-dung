import { AdminUserListSection } from '@/components/admin/AdminUserListSection';
import { validateAdminUserListQuery } from '@/lib/validation';
import { AdminUserService } from '@/services';

/** Trang quản lý tài khoản người dùng (T17.1 / UC20). */
export default async function AdminUsersPage({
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

  const query = validateAdminUserListQuery(params);
  const result = await AdminUserService.list(query);

  return <AdminUserListSection initial={result} query={query} />;
}
