import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Khung trang "Lời mời ứng tuyển" (/invitations) — T15.3.
 * Chặn truy cập: chưa đăng nhập → /login; sai vai trò (không phải sinh viên) → /dashboard.
 */
export default async function StudentInvitationsLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['STUDENT'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="student" title="Lời mời ứng tuyển" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
