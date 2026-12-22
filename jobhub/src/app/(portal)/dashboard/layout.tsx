import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout';
import { getServerAuthContext } from '@/middleware';

/**
 * Layout Dashboard khu vực Sinh viên (/dashboard).
 * Chặn truy cập: chưa đăng nhập → /login; Quản trị → /admin; Nhà tuyển dụng → /company.
 * Nhờ vậy tài khoản doanh nghiệp không bao giờ lạc vào dashboard của sinh viên.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');
  if (auth.user.role === 'ADMIN') redirect('/admin');
  if (auth.user.role === 'EMPLOYER') redirect('/company');

  return (
    <DashboardShell variant="student" title="Bảng điều khiển" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
