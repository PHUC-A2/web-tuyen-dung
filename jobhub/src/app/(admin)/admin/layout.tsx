import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout';

/** Layout khu vực quản trị (/admin): sidebar 248px, thu gọn 72px, drawer trên mobile. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell variant="admin" title="Quản trị hệ thống" userName="Quản trị viên">
      {children}
    </DashboardShell>
  );
}
