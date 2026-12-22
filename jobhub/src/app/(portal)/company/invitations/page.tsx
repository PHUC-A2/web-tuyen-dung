import { redirect } from 'next/navigation';
import { EmployerInvitationListSection } from '@/components/invitation/EmployerInvitationListSection';
import { validateInvitationListQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { InvitationService } from '@/services';
import type { InvitationStatus } from '@/types/enums';

/** Trang lời mời ứng tuyển nhà tuyển dụng đã gửi (T15.2 / UC17). */
export default async function CompanyInvitationsPage({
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

  const query = validateInvitationListQuery(params);
  const result = await InvitationService.listSent(auth.user.id, query);
  const highlightRaw = params.get('highlight');
  const highlightId = highlightRaw && Number.isInteger(Number(highlightRaw)) ? Number(highlightRaw) : null;

  return (
    <EmployerInvitationListSection
      initial={result}
      status={(query.status as InvitationStatus | undefined) ?? 'ALL'}
      highlightId={highlightId}
    />
  );
}
