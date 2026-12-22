import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';
import { ProfileTabs } from '@/components/profile/ProfileTabs';
import { requireServerRole } from '@/middleware';

/**
 * Layout khu vực hồ sơ sinh viên (/profile, T04 + T05).
 * Chặn truy cập: chưa đăng nhập → /login; không phải sinh viên → /dashboard.
 */
export default async function ProfileLayout({ children }: { children: ReactNode }) {
  const auth = await requireServerRole(['STUDENT'], {
    unauthenticated: '/login',
    forbidden: '/dashboard',
  });

  return (
    <DashboardShell variant="student" title="Hồ sơ của tôi" userName={auth.user.fullName}>
      <div className="flex flex-col gap-6">
        <ProfileTabs />
        {children}
      </div>
    </DashboardShell>
  );
}
