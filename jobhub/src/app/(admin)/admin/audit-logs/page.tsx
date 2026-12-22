import { AdminAuditLogListSection } from '@/components/admin/AdminAuditLogListSection';
import { validateAdminAuditLogListQuery } from '@/lib/validation';
import { AdminAuditLogService } from '@/services';

/** Trang nhật ký hệ thống (T20.2 / UC26, BR13). */
export default async function AdminAuditLogsPage({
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

  const query = validateAdminAuditLogListQuery(params);
  const result = await AdminAuditLogService.list(query);

  return <AdminAuditLogListSection initial={result} query={query} />;
}
