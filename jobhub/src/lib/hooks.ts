'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * Cho biết component đã hydrate trên client chưa (false khi render trên server).
 * Dùng thay cho `useEffect(() => setMounted(true))` để tránh setState trong effect.
 */
export function useIsMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
