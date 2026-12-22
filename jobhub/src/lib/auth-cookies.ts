import type { NextResponse } from 'next/server';
import { env } from './env';
import type { AuthTokenPair } from '@/types/auth';

/**
 * Quản lý cookie xác thực (HttpOnly) theo pttk-csdl.md mục 4.2.
 *
 * Tiền tố `__Host-` / `__Secure-` chỉ hợp lệ khi cookie có `Secure` (HTTPS). Vì vậy khi chạy
 * development trên HTTP, tên cookie được rút gọn để trình duyệt vẫn lưu được; production
 * tự động dùng đúng tên khuyến nghị trong tài liệu.
 */
const secure = env.isProduction;

export const ACCESS_TOKEN_COOKIE = secure ? '__Host-access_token' : 'access_token';
export const REFRESH_TOKEN_COOKIE = secure ? '__Secure-refresh_token' : 'refresh_token';

export type { AuthTokenPair };

const ACCESS_MAX_AGE = Math.round(env.auth.accessTokenTtlMinutes * 60);
const REFRESH_MAX_AGE = Math.round(env.auth.refreshTokenTtlDays * 24 * 60 * 60);

export function setAuthCookies(response: NextResponse, tokens: AuthTokenPair): void {
  response.cookies.set({
    name: ACCESS_TOKEN_COOKIE,
    value: tokens.accessToken,
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: ACCESS_MAX_AGE,
  });
  response.cookies.set({
    name: REFRESH_TOKEN_COOKIE,
    value: tokens.refreshToken,
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_MAX_AGE,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set({
    name: ACCESS_TOKEN_COOKIE,
    value: '',
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  response.cookies.set({
    name: REFRESH_TOKEN_COOKIE,
    value: '',
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
