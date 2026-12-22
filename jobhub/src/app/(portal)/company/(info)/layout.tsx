import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout';
import { getServerAuthContext } from '@/middleware';

/** Khung trang hồ sơ & xác minh doanh nghiệp (/company, /company/verification) — T07. */
export default async function CompanyInfoLayout({ children }: { children: ReactNode }) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  return (
    <DashboardShell variant="employer" title="Hồ sơ doanh nghiệp" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
