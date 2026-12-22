import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Layout khu vực quản trị (/admin): sidebar 248px, thu gọn 72px, drawer trên mobile.
 * Chỉ ADMIN được truy cập; chưa đăng nhập → /login, sai vai trò → /dashboard.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole('ADMIN', {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="admin" title="Quản trị hệ thống" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
