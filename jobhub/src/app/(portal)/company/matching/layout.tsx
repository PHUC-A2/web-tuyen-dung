import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout';
import { getServerAuthContext } from '@/middleware';

/** Khung trang chọn tin để xem gợi ý ứng viên (/company/matching) — T13. */
export default async function CompanyMatchingLayout({ children }: { children: ReactNode }) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  return (
    <DashboardShell variant="employer" title="Gợi ý ứng viên" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
