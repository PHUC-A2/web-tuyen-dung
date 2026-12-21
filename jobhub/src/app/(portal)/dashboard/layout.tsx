import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';

/** Layout Dashboard khu vực Client (/dashboard) — dành cho sinh viên/ứng viên. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell variant="student" title="Bảng điều khiển" userName="Nguyễn Minh Anh">
      {children}
    </DashboardShell>
  );
}
