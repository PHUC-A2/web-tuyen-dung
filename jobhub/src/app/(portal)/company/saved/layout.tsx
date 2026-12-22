import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { requireServerRole } from '@/middleware';

/** Khung trang hồ sơ ứng viên đã lưu của nhà tuyển dụng (/company/saved) — T15.1. */
export default async function CompanySavedLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['EMPLOYER'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="employer" title="Hồ sơ đã lưu" userName={auth.user.fullName}>
      {children}
    </DashboardShell>
  );
}
