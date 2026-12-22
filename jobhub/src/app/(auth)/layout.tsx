import type { ReactNode } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/layout';

/**
 * Layout khu vực xác thực (/login, /register, /verify-email, /forgot-password, /reset-password):
 * nền sáng, logo thương hiệu, nội dung canh giữa theo một cột dọc.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary-100 opacity-70 blur-3xl" />
        <div className="absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-primary-50 opacity-80 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>
        {children}
        <p className="mt-6 text-center text-body-sm text-text-tertiary">
          <Link
            href="/"
            className="font-medium text-text-link transition-colors duration-150 ease-out hover:text-text-link-hover hover:underline underline-offset-4"
          >
            &larr; Về trang chủ
          </Link>
        </p>
      </div>
    </div>
  );
}
