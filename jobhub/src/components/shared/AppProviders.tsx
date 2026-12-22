'use client';

import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui';
import { SearchProvider } from '@/components/search';
import { AuthProvider } from './AuthProvider';
import { MotionProvider } from './MotionProvider';

/** Gom các provider toàn cục (animation + toast + xác thực + tìm kiếm) để root layout bọc một lần. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <ToastProvider>
        <AuthProvider>
          <SearchProvider>{children}</SearchProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionProvider>
  );
}
