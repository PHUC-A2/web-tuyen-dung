import type { UserRole, UserStatus } from './enums';

/**
 * Kiểu dữ liệu dùng chung cho tầng xác thực (Service, Controller, Middleware, UI).
 */

/** Thông tin người dùng an toàn để trả về client (không có mật khẩu/hash). */
export interface PublicUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  avatarUrl: string | null;
  emailVerifiedAt: string | null;
}

/** Cặp token được cấp cho một phiên đăng nhập. */
export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

/** Thông tin ngữ cảnh request phục vụ ghi nhật ký (audit log). */
export interface RequestContext {
  ipAddress?: string;
  userAgent?: string;
}

/** Kết quả xác thực dùng cho controller/guard. */
export interface AuthContext {
  user: PublicUser;
  sessionId: number;
  /** Token mới khi phiên được làm mới tự động trong lúc xác thực. */
  rotatedTokens: AuthTokenPair | null;
}
