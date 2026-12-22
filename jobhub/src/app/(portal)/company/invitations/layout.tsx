import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/** Khung trang lời mời đã gửi của nhà tuyển dụng (/company/invitations) — T15.2. */
export default async function CompanyInvitationsLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['EMPLOYER'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="employer" title="Lời mời đã gửi" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
