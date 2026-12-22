import { NextResponse } from 'next/server';
import { env } from './env';

/**
 * Tiện ích HTTP dùng chung cho Route Handlers: bọc lỗi nghiệp vụ, trả JSON thống nhất,
 * đọc IP/User-Agent và kiểm tra Origin (chống CSRF cho request thay đổi dữ liệu).
 */

export type FieldErrors = Record<string, string>;

/** Lỗi nghiệp vụ có mã HTTP tường minh; message luôn là tiếng Việt hiển thị cho người dùng. */
export class ApiError extends Error {
  readonly status: number;
  readonly fields?: FieldErrors;

  constructor(status: number, message: string, fields?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function jsonError(status: number, message: string, fields?: FieldErrors): NextResponse {
  return NextResponse.json({ error: { message, fields } }, { status });
}

/** Chuyển lỗi bất kỳ thành response JSON thống nhất (500 cho lỗi không lường trước). */
export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return jsonError(error.status, error.message, error.fields);
  }
  console.error('[api] Lỗi không xác định:', error);
  return jsonError(500, 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.');
}

export async function readJsonBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new ApiError(400, 'Dữ liệu gửi lên không hợp lệ.');
  }
}

/** Đọc tham số đường dẫn dạng số nguyên dương; ném 404 khi giá trị không hợp lệ. */
export function parsePositiveId(
  value: string,
  notFoundMessage = 'Không tìm thấy dữ liệu yêu cầu.',
): number {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, notFoundMessage);
  }
  return id;
}

export function getClientIp(request: Request): string | undefined {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim().slice(0, 45);
  }
  const realIp = request.headers.get('x-real-ip');
  return realIp ? realIp.trim().slice(0, 45) : undefined;
}

export function getUserAgent(request: Request): string | undefined {
  const userAgent = request.headers.get('user-agent');
  return userAgent ? userAgent.slice(0, 500) : undefined;
}

function sameHost(candidate: string, origin: string): boolean {
  try {
    return new URL(candidate).host === new URL(origin).host;
  } catch {
    return false;
  }
}

/**
 * Kiểm tra Origin cho các request thay đổi dữ liệu (POST/PUT/PATCH/DELETE).
 * Bảo vệ cơ chế Cookie (SameSite=Lax) trước tấn công CSRF theo khuyến nghị pttk-csdl.md mục 4.2.
 */
export function assertTrustedOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  if (!origin) return; // Không có Origin: request không xuất phát từ trình duyệt.

  const candidates = [
    new URL(request.url).origin,
    env.appUrl,
    ...(env.isProduction ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000']),
  ];

  if (!candidates.some((candidate) => sameHost(candidate, origin))) {
    throw new ApiError(403, 'Yêu cầu bị từ chối do không đúng nguồn gốc (Origin).');
  }
}
