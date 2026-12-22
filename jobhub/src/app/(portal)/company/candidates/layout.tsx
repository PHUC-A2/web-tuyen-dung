import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout';
import { getServerAuthContext } from '@/middleware';

/** Khung trang tìm kiếm ứng viên (/company/candidates) — T10. */
export default async function CompanyCandidatesLayout({ children }: { children: ReactNode }) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  return (
    <DashboardShell variant="employer" title="Ứng viên" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
