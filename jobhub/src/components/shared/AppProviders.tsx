'use client';

import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui';
import { AuthProvider } from './AuthProvider';
import { MotionProvider } from './MotionProvider';

/** Gom các provider toàn cục (animation + toast + xác thực) để root layout bọc một lần. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
      </ToastProvider>
    </MotionProvider>
  );
}
