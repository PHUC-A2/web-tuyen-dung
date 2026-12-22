import type { CompanyStatus, UserRole, UserStatus, VerificationStatus } from './enums';

/**
 * DTO cho khu vực quản trị (T17 — UC20/UC21): quản lý tài khoản người dùng và
 * xác minh doanh nghiệp.
 */

/* -------------------------------------------------------------------------- */
/* UC20 — Quản lý tài khoản người dùng (T17.1)                                */
/* -------------------------------------------------------------------------- */

export interface AdminUserListItemDto {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  status: UserStatus;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

/** Bộ lọc danh sách người dùng (vai trò, trạng thái, từ khóa) và phân trang. */
export interface AdminUserListQuery {
  role?: UserRole;
  status?: UserStatus;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface AdminUserListDto {
  items: AdminUserListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Tóm tắt hồ sơ doanh nghiệp gắn kèm tài khoản Employer. */
export interface AdminUserCompanySummaryDto {
  id: number;
  name: string;
  slug: string;
  verificationStatus: VerificationStatus;
}

export interface AdminUserDetailDto extends AdminUserListItemDto {
  company: AdminUserCompanySummaryDto | null;
}

/** Các trường admin được phép cập nhật trực tiếp (không đổi mật khẩu/vai trò qua API này). */
export interface AdminUserUpdateValues {
  fullName: string;
  phone: string | null;
}

/* -------------------------------------------------------------------------- */
/* UC21 — Xác minh doanh nghiệp (T17.2)                                       */
/* -------------------------------------------------------------------------- */

export interface AdminCompanyListItemDto {
  id: number;
  ownerUserId: number;
  ownerName: string | null;
  ownerEmail: string | null;
  name: string;
  slug: string;
  taxCode: string | null;
  industryName: string | null;
  email: string | null;
  phone: string | null;
  province: string | null;
  verificationStatus: VerificationStatus;
  status: CompanyStatus;
  verifiedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

/** Bộ lọc danh sách doanh nghiệp theo trạng thái xác minh và từ khóa. */
export interface AdminCompanyListQuery {
  verificationStatus?: VerificationStatus;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface AdminCompanyListDto {
  items: AdminCompanyListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AdminCompanyDetailDto extends AdminCompanyListItemDto {
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  address: string | null;
  verifiedById: number | null;
}

/** Quyết định xác minh doanh nghiệp: duyệt (VERIFIED) hoặc từ chối (REJECTED + lý do). */
export const ADMIN_COMPANY_DECISIONS = ['VERIFIED', 'REJECTED'] as const;
export type AdminCompanyDecision = (typeof ADMIN_COMPANY_DECISIONS)[number];

/** Nhãn tiếng Việt của vai trò & trạng thái tài khoản (dùng chung Service & UI). */
export const ADMIN_USER_ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: 'Sinh viên',
  EMPLOYER: 'Nhà tuyển dụng',
  ADMIN: 'Quản trị viên',
};

export const ADMIN_USER_STATUS_LABELS: Record<UserStatus, string> = {
  PENDING_EMAIL: 'Chờ xác thực email',
  ACTIVE: 'Đang hoạt động',
  LOCKED: 'Đã khóa',
  DISABLED: 'Vô hiệu hóa',
};

export const ADMIN_COMPANY_STATUS_LABELS: Record<CompanyStatus, string> = {
  ACTIVE: 'Đang hoạt động',
  LOCKED: 'Đã khóa',
};
