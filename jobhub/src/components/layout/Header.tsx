'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Menu } from 'lucide-react';
import { Button, Drawer } from '@/components/ui';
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
  { key: 'companies', label: 'Doanh nghiệp', href: '/companies' },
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
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="app-container flex h-[72px] items-center justify-between gap-4">
        <div className="flex items-center gap-8">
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

        <div className="hidden items-center gap-2 lg:flex">
          <Button variant="ghost" size="md" onClick={() => router.push('/login')}>
            Đăng nhập
          </Button>
          <Button variant="primary" size="md" onClick={() => router.push('/register')}>
            Đăng ký
          </Button>
        </div>

        <button
          type="button"
          aria-label="Mở menu điều hướng"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700 lg:hidden"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title="Menu" side="left" size="sm">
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
        <div className="mt-6 flex flex-col gap-2 border-t border-border-light pt-4">
          <Button variant="secondary" size="md" fullWidth onClick={() => router.push('/login')}>
            Đăng nhập
          </Button>
          <Button variant="primary" size="md" fullWidth onClick={() => router.push('/register')}>
            Đăng ký
          </Button>
        </div>
      </Drawer>
    </header>
  );
}
