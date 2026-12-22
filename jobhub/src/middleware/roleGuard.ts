import { redirect } from 'next/navigation';
import { ApiError } from '@/lib/http';
import { getServerAuthContext, requireAuth } from './auth';
import type { AuthContext, PublicUser } from '@/types/auth';
import type { UserRole } from '@/types/enums';

/**
 * Middleware phân quyền (T03.4): kiểm tra vai trò STUDENT / EMPLOYER / ADMIN.
 * Dùng `requireRole` cho API (trả 401/403) và `requireServerRole` cho Layout (chuyển hướng).
 */

export function hasRole(user: PublicUser, roles: UserRole | UserRole[]): boolean {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return allowed.includes(user.role);
}

/** Chặn theo vai trò cho Route Handler: ném 403 khi không đủ quyền. */
export async function requireRole(request: Request, roles: UserRole | UserRole[]): Promise<AuthContext> {
  const auth = await requireAuth(request);
  if (!hasRole(auth.user, roles)) {
    throw new ApiError(403, 'Bạn không có quyền truy cập chức năng này.');
  }
  return auth;
}

/**
 * Chặn theo vai trò cho Layout (Server Component): chuyển hướng khi chưa đăng nhập
 * hoặc sai vai trò — phân tách luồng Client (`/dashboard`) và Admin (`/admin`).
 */
export async function requireServerRole(
  roles: UserRole | UserRole[],
  redirects: { unauthenticated: string; forbidden: string },
): Promise<AuthContext> {
  const auth = await getServerAuthContext();
  if (!auth) {
    redirect(redirects.unauthenticated);
  }
  if (!hasRole(auth.user, roles)) {
    redirect(redirects.forbidden);
  }
  return auth;
}
