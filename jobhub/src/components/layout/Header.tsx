'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, LogOut, Menu, User } from 'lucide-react';
import { Avatar, Button, Drawer, Dropdown, useToast } from '@/components/ui';
import { useAuth } from '@/components/shared';
import { HeaderSearch } from '@/components/search';
import { NotificationBell } from '@/components/notification/NotificationBell';
import { ROLE_LABELS, dashboardPathForRole } from '@/lib/auth-nav';
import { BrandLogo } from './BrandLogo';
import { cn } from '@/lib/utils';

interface ClientNavItem {
  key: string;
  label: string;
  href: string;
}

const CLIENT_NAV: ClientNavItem[] = [
  { key: 'home', label: 'Trang chủ', href: '/' },
  { key: 'jobs', label: 'Việc làm', href: '/jobs' },
  { key: 'about', label: 'Về chúng tôi', href: '/about' },
];

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

const desktopNavClass =
  'inline-flex items-center rounded-md px-3 py-2.5 text-body font-medium transition-colors duration-150 ease-out';
const mobileNavClass =
  'flex h-11 items-center rounded-md px-3 text-body font-medium transition-colors duration-150 ease-out';

/** Header khu vực Client: nền trắng, logo trái, điều hướng giữa, tài khoản phải. */
export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { user, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await logout();
    toast.success('Đã đăng xuất', 'Hẹn gặp lại bạn lần sau!');
    router.push('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="app-container flex h-[72px] items-center gap-4">
        <div className="flex shrink-0 items-center gap-8">
          <BrandLogo />
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
            {CLIENT_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    desktopNavClass,
                    active
                      ? 'bg-primary-50 font-semibold text-primary-700'
                      : 'text-text-secondary hover:bg-primary-50 hover:text-primary-700',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden min-w-0 flex-1 justify-center lg:flex">
          <HeaderSearch />
        </div>

        <div className="ml-auto hidden shrink-0 items-center gap-2 lg:flex">
          {isLoading ? (
            <div className="h-10 w-28 animate-pulse rounded-md bg-surface-secondary" aria-hidden="true" />
          ) : user ? (
            <>
              <NotificationBell />
              <Dropdown
                align="right"
                trigger={
                  <span className="inline-flex items-center gap-2 rounded-md p-1 pr-3 transition-colors duration-150 ease-out hover:bg-surface-secondary">
                    <Avatar size="sm" name={user.fullName} src={user.avatarUrl} />
                    <span className="flex flex-col items-start leading-tight">
                      <span className="text-body-sm font-semibold text-text-primary">{user.fullName}</span>
                      <span className="text-caption text-text-tertiary">{ROLE_LABELS[user.role]}</span>
                    </span>
                  </span>
                }
                items={[
                  {
                    key: 'dashboard',
                    label: 'Bảng điều khiển',
                    icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
                    onClick: () => router.push(dashboardPathForRole(user.role)),
                  },
                  {
                    key: 'profile',
                    label: 'Hồ sơ cá nhân',
                    icon: <User className="h-4 w-4" aria-hidden="true" />,
                    onClick: () =>
                      router.push(
                        user.role === 'ADMIN' ? '/admin' : user.role === 'EMPLOYER' ? '/company' : '/profile',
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
            </>
          ) : (
            <>
              <Button variant="ghost" size="md" onClick={() => router.push('/login')}>
                Đăng nhập
              </Button>
              <Button variant="primary" size="md" onClick={() => router.push('/register')}>
                Đăng ký
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Mở menu điều hướng"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700 lg:hidden"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title="Menu" side="left" size="sm">
        <div className="mb-5">
          <HeaderSearch variant="block" />
        </div>
        <nav aria-label="Điều hướng di động" className="flex flex-col gap-1">
          {CLIENT_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  mobileNavClass,
                  active
                    ? 'bg-primary-50 font-semibold text-primary-700'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-primary-700',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 flex flex-col gap-3 border-t border-border-light pt-4">
          {isLoading ? (
            <div className="h-10 w-full animate-pulse rounded-md bg-surface-secondary" aria-hidden="true" />
          ) : user ? (
            <>
              <div className="flex items-center gap-3">
                <Avatar size="md" name={user.fullName} src={user.avatarUrl} />
                <span className="flex flex-col leading-tight">
                  <span className="text-body font-semibold text-text-primary">{user.fullName}</span>
                  <span className="text-caption text-text-tertiary">{ROLE_LABELS[user.role]}</span>
                </span>
              </div>
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => {
                  setMobileOpen(false);
                  router.push('/notifications');
                }}
              >
                Thông báo
              </Button>
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => {
                  setMobileOpen(false);
                  router.push(dashboardPathForRole(user.role));
                }}
              >
                Bảng điều khiển
              </Button>
              <Button
                variant="danger"
                size="md"
                fullWidth
                leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                onClick={async () => {
                  setMobileOpen(false);
                  await handleLogout();
                }}
              >
                Đăng xuất
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="md" fullWidth onClick={() => router.push('/login')}>
                Đăng nhập
              </Button>
              <Button variant="primary" size="md" fullWidth onClick={() => router.push('/register')}>
                Đăng ký
              </Button>
            </>
          )}
        </div>
      </Drawer>
    </header>
  );
}
