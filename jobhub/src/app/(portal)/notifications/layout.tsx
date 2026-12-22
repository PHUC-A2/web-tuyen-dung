import type { ReactNode } from 'react';
import { DashboardShell, type DashboardVariant } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Khung trang "Thông báo" (/notifications) — T16.2 / UC19.
 * Chặn truy cập: chưa đăng nhập → /login; chọn khung theo vai trò của người dùng.
 */
export default async function NotificationsLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['STUDENT', 'EMPLOYER', 'ADMIN'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  const variant: DashboardVariant =
    auth.user.role === 'EMPLOYER' ? 'employer' : auth.user.role === 'ADMIN' ? 'admin' : 'student';

  return (
    <DashboardShell variant={variant} title="Thông báo" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
