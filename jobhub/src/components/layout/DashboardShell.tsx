'use client';

import { useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut, Menu, SlidersHorizontal, User } from 'lucide-react';
import { Avatar, Drawer, Dropdown, useToast } from '@/components/ui';
import { useAuth } from '@/components/shared';
import { NotificationBell } from '@/components/notification/NotificationBell';
import { Sidebar, SidebarNav } from './Sidebar';
import { ADMIN_NAV, DASHBOARD_NAV, EMPLOYER_NAV, resolveActiveKey, type SidebarNavGroup } from './nav-config';
import { pageTransition } from '@/lib/motion';

export type DashboardVariant = 'admin' | 'student' | 'employer';

const NAV_BY_VARIANT: Record<DashboardVariant, SidebarNavGroup[]> = {
  admin: ADMIN_NAV,
  student: DASHBOARD_NAV,
  employer: EMPLOYER_NAV,
};

export interface DashboardShellProps {
  variant: DashboardVariant;
  title: string;
  /** Tên người dùng hiển thị ở góc phải. */
  userName?: string;
  breadcrumb?: ReactNode;
  children: ReactNode;
}

/**
 * Khung dashboard dùng chung cho Admin và Dashboard Client:
 * sidebar 248px (thu gọn 72px) trên desktop, chuyển thành drawer trên mobile.
 */
export function DashboardShell({ variant, title, userName = 'Người dùng', breadcrumb, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  // Lưu đường dẫn tại thời điểm mở drawer; tự đóng khi điều hướng sang trang khác.
  const [openPath, setOpenPath] = useState<string | null>(null);

  const groups = NAV_BY_VARIANT[variant];
  const activeKey = resolveActiveKey(groups, pathname);
  const mobileOpen = openPath === pathname;
  const openMobile = () => setOpenPath(pathname);
  const closeMobile = () => setOpenPath(null);

  async function handleLogout() {
    await logout();
    toast.success('Đã đăng xuất', 'Hẹn gặp lại bạn lần sau!');
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar desktop — sticky, chiếm toàn bộ chiều cao màn hình. */}
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <Sidebar
          groups={groups}
          activeKey={activeKey}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          showCollapseButton
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center gap-3 border-b border-border bg-surface px-4 sm:px-6">
          <button
            type="button"
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileOpen}
            onClick={openMobile}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700 lg:hidden"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="truncate text-h4 font-semibold text-text-primary">{title}</h1>
            {breadcrumb ? <div className="hidden sm:block">{breadcrumb}</div> : null}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />
            <Dropdown
              align="right"
              trigger={
                <span className="inline-flex items-center gap-2 rounded-md p-1 pr-2 transition-colors duration-150 ease-out hover:bg-surface-secondary">
                  <Avatar size="sm" name={userName} />
                  <span className="hidden text-body-sm font-medium text-text-primary sm:inline">{userName}</span>
                </span>
              }
              items={[
                {
                  key: 'profile',
                  label: 'Hồ sơ cá nhân',
                  icon: <User className="h-4 w-4" aria-hidden="true" />,
                  onClick: () =>
                    router.push(variant === 'admin' ? '/admin' : variant === 'employer' ? '/company' : '/profile'),
                },
                {
                  key: 'settings',
                  label: 'Cài đặt',
                  icon: <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />,
                  onClick: () =>
                    router.push(
                      variant === 'admin' ? '/admin' : variant === 'employer' ? '/company' : '/profile/preferences',
                    ),
                },
                {
                  key: 'logout',
                  label: 'Đăng xuất',
                  danger: true,
                  icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
                  onClick: handleLogout,
                },
              ]}
            />
          </div>
        </header>

        <motion.main
          variants={pageTransition}
          initial="hidden"
          animate="visible"
          className="flex-1 p-4 sm:p-6"
        >
          {children}
        </motion.main>
      </div>

      {/* Menu di động: sidebar chuyển thành drawer. */}
      <Drawer
        open={mobileOpen}
        onClose={closeMobile}
        title="Menu"
        side="left"
        size="sm"
        className="w-[280px] max-w-[85vw]"
      >
        <SidebarNav groups={groups} activeKey={activeKey} onNavigate={closeMobile} />
      </Drawer>
    </div>
  );
}
