import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Layout khu vực CV (/cv, T06).
 * Chặn truy cập: chưa đăng nhập → /login; không phải sinh viên → /dashboard.
 */
export default async function CvLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['STUDENT'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="student" title="CV của tôi" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
