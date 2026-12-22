import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Layout Dashboard khu vực Client (/dashboard) — dành cho sinh viên/nhà tuyển dụng.
 * Chặn truy cập: chưa đăng nhập → /login, sai vai trò (ADMIN) → /admin.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['STUDENT', 'EMPLOYER'], {
    unauthenticated: '/login',
    forbidden: '/admin',
  });

  return (
    <DashboardShell variant="student" title="Bảng điều khiển" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
