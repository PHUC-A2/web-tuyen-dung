import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, setAuthCookies } from '@/lib/auth-cookies';
import { getClientIp, getUserAgent, ApiError } from '@/lib/http';
import { hashToken, verifyAccessToken, verifyRefreshToken } from '@/lib/jwt';
import { AuthSessionRepository, UserRepository } from '@/repositories';
import { AuthService, toPublicUser } from '@/services';
import type { AuthContext, RequestContext } from '@/types/auth';

/**
 * Middleware xác thực (T03.4): xác thực Access JWT từ HttpOnly Cookie,
 * tự động thử refresh khi Access Token hết hạn, và cung cấp ngữ cảnh cho controller/guard.
 */

/** Đọc một cookie từ header của Request (hoạt động cho cả Request và NextRequest). */
export function readCookie(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return undefined;

  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) continue;
    const key = trimmed.slice(0, separatorIndex);
    if (key !== name) continue;
    const value = trimmed.slice(separatorIndex + 1);
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return undefined;
}

/** Gom IP + User-Agent của request để phục vụ ghi nhật ký. */
export function requestContext(request: Request): RequestContext {
  return { ipAddress: getClientIp(request), userAgent: getUserAgent(request) };
}

/**
 * Xác thực người dùng cho API: ưu tiên Access Token, nếu không hợp lệ thì thử refresh
 * (rotate) và trả token mới cho controller gắn vào response.
 */
export async function requireAuth(request: Request): Promise<AuthContext> {
  const unauthorized = new ApiError(401, 'Bạn cần đăng nhập để tiếp tục.');

  const accessToken = readCookie(request, ACCESS_TOKEN_COOKIE);
  const payload = verifyAccessToken(accessToken);

  if (payload) {
    const user = await UserRepository.findById(Number(payload.sub));
    if (!user || user.status !== 'ACTIVE') {
      throw unauthorized;
    }
    return { user: toPublicUser(user), sessionId: Number(payload.sid), rotatedTokens: null };
  }

  const refreshToken = readCookie(request, REFRESH_TOKEN_COOKIE);
  if (refreshToken) {
    const refreshed = await AuthService.refresh(refreshToken, requestContext(request));
    return { user: refreshed.user, sessionId: refreshed.sessionId, rotatedTokens: refreshed.tokens };
  }

  throw unauthorized;
}

/** Xác định phiên hiện tại (kể cả khi Access Token đã hết hạn) — dùng cho đăng xuất. */
export async function resolveSessionIdentity(
  request: Request,
): Promise<{ userId: number; sessionId: number } | null> {
  const accessToken = readCookie(request, ACCESS_TOKEN_COOKIE);
  const accessPayload = verifyAccessToken(accessToken);
  if (accessPayload) {
    return { userId: Number(accessPayload.sub), sessionId: Number(accessPayload.sid) };
  }

  const refreshToken = readCookie(request, REFRESH_TOKEN_COOKIE);
  const refreshPayload = verifyRefreshToken(refreshToken);
  if (refreshPayload && refreshToken) {
    const session = await AuthSessionRepository.findByRefreshTokenHash(hashToken(refreshToken));
    if (session && session.userId === Number(refreshPayload.sub)) {
      return { userId: session.userId, sessionId: session.id };
    }
  }
  return null;
}

/** Gắn cookie token mới vào response khi phiên vừa được làm mới tự động. */
export function applyAuthCookies(response: NextResponse, auth: AuthContext): NextResponse {
  if (auth.rotatedTokens) {
    setAuthCookies(response, auth.rotatedTokens);
  }
  return response;
}

/**
 * Xác thực trong Server Component / Layout (không thể ghi cookie).
 * Chấp nhận phiên nếu Access Token còn hạn, hoặc Refresh Token còn hiệu lực.
 */
export async function getServerAuthContext(): Promise<AuthContext | null> {
  const store = await cookies();

  const accessToken = store.get(ACCESS_TOKEN_COOKIE)?.value;
  const payload = verifyAccessToken(accessToken);
  if (payload) {
    const user = await UserRepository.findById(Number(payload.sub));
    if (user && user.status === 'ACTIVE') {
      return { user: toPublicUser(user), sessionId: Number(payload.sid), rotatedTokens: null };
    }
    return null;
  }

  const refreshToken = store.get(REFRESH_TOKEN_COOKIE)?.value;
  const refreshPayload = verifyRefreshToken(refreshToken);
  if (refreshPayload && refreshToken) {
    const session = await AuthSessionRepository.findByRefreshTokenHash(hashToken(refreshToken));
    if (
      session &&
      session.userId === Number(refreshPayload.sub) &&
      session.revokedAt === null &&
      session.expiresAt > new Date()
    ) {
      const user = await UserRepository.findById(session.userId);
      if (user && user.status === 'ACTIVE') {
        return { user: toPublicUser(user), sessionId: session.id, rotatedTokens: null };
      }
    }
  }

  return null;
}
