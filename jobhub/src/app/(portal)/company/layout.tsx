import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/**
 * Layout khu vực hồ sơ doanh nghiệp (/company, T07) — dành cho tài khoản Employer.
 * Chặn truy cập: chưa đăng nhập → /login; sai vai trò → /dashboard.
 */
export default async function CompanyLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['EMPLOYER'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="employer" title="Hồ sơ doanh nghiệp" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
