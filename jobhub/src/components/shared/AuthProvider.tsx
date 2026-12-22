'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import type { PublicUser } from '@/types/auth';

/**
 * Ngữ cảnh xác thực phía Client (T03): nạp người dùng hiện tại từ `GET /api/me`,
 * theo dõi trạng thái tải và cung cấp hàm đăng xuất dùng chung cho Header/Dashboard.
 */
interface AuthContextValue {
  user: PublicUser | null;
  isLoading: boolean;
  refresh: () => Promise<PublicUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Nạp người dùng hiện tại từ API; không chạm tới state nên an toàn khi gọi trong effect. */
async function fetchCurrentUser(): Promise<PublicUser | null> {
  try {
    const data = await apiRequest<{ user: PublicUser }>('/api/me');
    return data.user;
  } catch {
    // 401 (chưa đăng nhập) và các lỗi khác đều coi như chưa có phiên hợp lệ.
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async (): Promise<PublicUser | null> => {
    const next = await fetchCurrentUser();
    setUser(next);
    return next;
  }, []);

  useEffect(() => {
    let active = true;
    void fetchCurrentUser().then((next) => {
      if (!active) return;
      setUser(next);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/logout', { method: 'POST' });
    } catch (error) {
      // Phiên đã hết hạn cũng coi như đăng xuất thành công.
      if (!(error instanceof ApiRequestError)) throw error;
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, refresh, logout }),
    [user, isLoading, refresh, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Truy cập ngữ cảnh xác thực; báo lỗi rõ ràng nếu dùng ngoài `AuthProvider`. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong <AuthProvider>.');
  }
  return context;
}
