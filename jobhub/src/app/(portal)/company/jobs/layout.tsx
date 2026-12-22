import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout';
import { getServerAuthContext } from '@/middleware';

/** Khung trang quản lý tin tuyển dụng (/company/jobs) — T08. */
export default async function CompanyJobsLayout({ children }: { children: ReactNode }) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  return (
    <DashboardShell variant="employer" title="Tin tuyển dụng" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
