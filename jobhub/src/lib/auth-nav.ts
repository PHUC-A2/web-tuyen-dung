import type { UserRole } from '@/types/enums';

/** Điểm đến sau khi đăng nhập, tách biệt khu vực Client (`/dashboard`) và Quản trị (`/admin`). */
export function dashboardPathForRole(role: UserRole): string {
  return role === 'ADMIN' ? '/admin' : '/dashboard';
}

export const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: 'Sinh viên',
  EMPLOYER: 'Nhà tuyển dụng',
  ADMIN: 'Quản trị viên',
};
