'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';

/**
 * Cấu hình Framer Motion toàn cục.
 * `reducedMotion="user"` tự động tắt animation khi người dùng bật prefers-reduced-motion
 * (đồng bộ với override CSS trong globals.scss).
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
