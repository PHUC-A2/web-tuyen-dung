'use client';

import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui';
import { MotionProvider } from './MotionProvider';

/** Gom các provider toàn cục (animation + toast) để root layout bọc một lần. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <ToastProvider>{children}</ToastProvider>
    </MotionProvider>
  );
}
