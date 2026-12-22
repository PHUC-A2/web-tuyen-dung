import type { UserRole } from '@/types/enums';

/**
 * Điểm đến sau khi đăng nhập, tách biệt theo khu vực của từng vai trò:
 * Quản trị (`/admin`), Nhà tuyển dụng (`/company`) và Sinh viên (`/dashboard`).
 */
export function dashboardPathForRole(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'EMPLOYER') return '/company';
  return '/dashboard';
}

export const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: 'Sinh viên',
  EMPLOYER: 'Nhà tuyển dụng',
  ADMIN: 'Quản trị viên',
};
