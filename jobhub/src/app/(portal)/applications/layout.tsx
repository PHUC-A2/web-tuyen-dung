import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Khung trang "Đơn ứng tuyển của tôi" (/applications) — T14.2.
 * Chặn truy cập: chưa đăng nhập → /login; sai vai trò (không phải sinh viên) → /dashboard.
 */
export default async function StudentApplicationsLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['STUDENT'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="student" title="Đơn ứng tuyển của tôi" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
