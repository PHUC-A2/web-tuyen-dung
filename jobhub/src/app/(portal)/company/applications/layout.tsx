import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/** Khung trang quản lý ứng tuyển của nhà tuyển dụng (/company/applications) — T14.3. */
export default async function CompanyApplicationsLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['EMPLOYER'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="employer" title="Ứng tuyển" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
