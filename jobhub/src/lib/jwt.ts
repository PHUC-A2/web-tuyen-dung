import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { env } from './env';
import type { UserRole } from '@/types/enums';

/**
 * Ký & xác minh JWT (Access / Refresh) và sinh các giá trị token/OTP ngẫu nhiên.
 * Bám theo pttk-csdl.md mục 4.2–4.3 và T03 của task-list.md.
 */

export const TOKEN_TYPES = ['access', 'refresh'] as const;
export type TokenType = (typeof TOKEN_TYPES)[number];

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  /** id phiên đăng nhập tương ứng trong auth_sessions. */
  sid: string;
  type: 'access';
}

/**
 * Refresh Token được ký bằng JWT; chỉ giá trị băm (SHA-256) được lưu ở `auth_sessions`
 * nên payload không cần mang thêm định danh phiên.
 */
export interface RefreshTokenPayload {
  sub: string;
  type: 'refresh';
}

const baseOptions: SignOptions = {
  issuer: env.auth.issuer,
  audience: env.auth.audience,
};

function minutesToSeconds(minutes: number): number {
  return Math.round(minutes * 60);
}

function daysToSeconds(days: number): number {
  return Math.round(days * 24 * 60 * 60);
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, env.auth.accessTokenSecret, {
    ...baseOptions,
    expiresIn: minutesToSeconds(env.auth.accessTokenTtlMinutes),
  });
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'refresh' }, env.auth.refreshTokenSecret, {
    ...baseOptions,
    expiresIn: daysToSeconds(env.auth.refreshTokenTtlDays),
    // `jti` ngẫu nhiên bảo đảm mỗi Refresh Token là duy nhất (tránh trùng hash trong cùng một giây).
    jwtid: randomBytes(16).toString('hex'),
  });
}

/**
 * Xác minh token. Trả về `null` khi token sai/hết hạn để tầng gọi tự quyết định
 * (không ném lỗi trong luồng đọc cookie).
 */
function verify<T extends JwtPayload>(token: string | undefined, secret: string, expectedType: TokenType): T | null {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, secret, {
      issuer: env.auth.issuer,
      audience: env.auth.audience,
    });
    if (typeof decoded === 'string') return null;
    if (decoded.type !== expectedType) return null;
    return decoded as T;
  } catch {
    return null;
  }
}

export function verifyAccessToken(token: string | undefined): AccessTokenPayload | null {
  return verify<AccessTokenPayload>(token, env.auth.accessTokenSecret, 'access');
}

export function verifyRefreshToken(token: string | undefined): RefreshTokenPayload | null {
  return verify<RefreshTokenPayload>(token, env.auth.refreshTokenSecret, 'refresh');
}

/** Sinh OTP gồm toàn chữ số (mặc định 6 ký tự). */
export function generateOtpCode(length = 6): string {
  const max = 10 ** length;
  return randomInt(0, max).toString().padStart(length, '0');
}

/** Sinh giá trị Refresh Token ngẫu nhiên (chỉ giá trị hash được lưu vào CSDL). */
export function generateRefreshTokenValue(): string {
  return randomBytes(48).toString('base64url');
}

/**
 * Băm token bằng SHA-256 (hex 64 ký tự) — khớp cột `auth_sessions.refresh_token_hash CHAR(64)`.
 * Refresh token có độ ngẫu nhiên cao nên hash nhanh là phù hợp và tra cứu được theo chỉ mục UNIQUE.
 */
export function hashToken(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** So sánh chuỗi theo thời gian hằng định. */
export function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}
