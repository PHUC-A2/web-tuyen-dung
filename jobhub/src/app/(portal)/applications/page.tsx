import { redirect } from 'next/navigation';
import { StudentApplicationListSection } from '@/components/application/StudentApplicationListSection';
import { validateApplicationListQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { ApplicationService } from '@/services';
import type { ApplicationStatus } from '@/types/enums';

/** Trang theo dõi & rút đơn ứng tuyển của sinh viên (T14.2 / UC14). */
export default async function StudentApplicationsPage({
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
  const result = await ApplicationService.listMine(auth.user.id, query);
  const highlightRaw = params.get('highlight');
  const highlightId = highlightRaw && Number.isInteger(Number(highlightRaw)) ? Number(highlightRaw) : null;

  return (
    <StudentApplicationListSection
      initial={result}
      status={(query.status as ApplicationStatus | undefined) ?? 'ALL'}
      highlightId={highlightId}
    />
  );
}
