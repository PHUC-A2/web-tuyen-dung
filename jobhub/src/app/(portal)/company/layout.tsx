import type { ReactNode } from 'react';
import { requireServerRole } from '@/middleware';

/**
 * Layout khu vực nhà tuyển dụng (/company) — chặn truy cập trước khi vào các trang con.
 * Chưa đăng nhập → /login; sai vai trò → /dashboard.
 * Khung giao diện (DashboardShell) được đặt ở từng nhóm trang để tiêu đề phù hợp.
 */
export default async function CompanyLayout({ children }: { children: ReactNode }) {
  await requireServerRole(['EMPLOYER'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return <>{children}</>;
}
