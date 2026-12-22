'use client';

/**
 * Trình gọi API dùng chung cho Client Component.
 * Chuẩn hóa cách đọc `{ data }` khi thành công và `{ error: { message, fields } }` khi thất bại
 * (khớp định dạng do `src/lib/http.ts` trả về).
 */

export type ApiFieldErrors = Record<string, string>;

/** Lỗi trả về từ API, kèm mã HTTP và lỗi theo từng trường biểu mẫu. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly fields?: ApiFieldErrors;

  constructor(status: number, message: string, fields?: ApiFieldErrors) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.fields = fields;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
}

interface ApiEnvelope<T> {
  data?: T;
  error?: { message?: string; fields?: ApiFieldErrors };
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options;
  // FormData (kèm tệp) gửi nguyên dạng; để trình duyệt tự đặt Content-Type có boundary.
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: isFormData || !body ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiRequestError(0, 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng.');
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      payload?.error?.message ?? 'Đã xảy ra lỗi. Vui lòng thử lại sau.',
      payload?.error?.fields,
    );
  }

  return payload?.data as T;
}
