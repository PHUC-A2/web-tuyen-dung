/**
 * Đọc và kiểm tra biến môi trường tập trung.
 * Toàn bộ thông tin kết nối được lấy từ `.env`, không hardcode ở nơi khác.
 */

function readString(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Thiếu biến môi trường bắt buộc: ${name}`);
  }
  return value;
}

function readNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    throw new Error(`Biến môi trường ${name} phải là số`);
  }
  return parsed;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';

export const env = {
  nodeEnv,
  isDevelopment: nodeEnv === 'development',
  isProduction: nodeEnv === 'production',
  db: {
    host: readString('DB_HOST', 'localhost'),
    port: readNumber('DB_PORT', 3306),
    user: readString('DB_USER', 'root'),
    password: process.env.DB_PASSWORD ?? '',
    name: readString('DB_NAME', 'jobhub'),
  },
  smtp: {
    host: readString('SMTP_HOST', 'smtp.gmail.com'),
    port: readNumber('SMTP_PORT', 587),
    user: process.env.SMTP_USER ?? '',
    password: process.env.SMTP_PASSWORD ?? '',
  },
} as const;
