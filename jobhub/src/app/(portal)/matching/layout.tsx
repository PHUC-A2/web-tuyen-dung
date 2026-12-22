import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Khung trang gợi ý việc làm cho sinh viên (/matching) — T12.
 * Chưa đăng nhập → /login; sai vai trò → /dashboard.
 */
export default async function MatchingLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['STUDENT'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="student" title="Việc làm phù hợp" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
