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
const isProduction = nodeEnv === 'production';

/**
 * Khoá bí mật (JWT secret): bắt buộc phải khai báo ở production,
 * ở môi trường phát triển dùng giá trị mặc định để tiện chạy cục bộ.
 */
function readSecret(name: string, developmentFallback: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    if (isProduction) {
      throw new Error(`Thiếu biến môi trường bắt buộc ở production: ${name}`);
    }
    return developmentFallback;
  }
  return value;
}

export const env = {
  nodeEnv,
  isDevelopment: nodeEnv === 'development',
  isProduction,
  appUrl: process.env.APP_URL ?? 'http://localhost:3000',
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
  auth: {
    accessTokenSecret: readSecret('JWT_ACCESS_SECRET', 'dev-access-token-secret-change-me'),
    refreshTokenSecret: readSecret('JWT_REFRESH_SECRET', 'dev-refresh-token-secret-change-me'),
    issuer: 'jobhub',
    audience: 'jobhub-client',
    /** Access Token sống ngắn (10–15 phút). */
    accessTokenTtlMinutes: readNumber('ACCESS_TOKEN_TTL_MINUTES', 15),
    /** Refresh Token sống dài (7–30 ngày). */
    refreshTokenTtlDays: readNumber('REFRESH_TOKEN_TTL_DAYS', 30),
  },
  otp: {
    /** Thời hạn hiệu lực của OTP (phút). */
    ttlMinutes: readNumber('OTP_TTL_MINUTES', 10),
    /** Số lần nhập sai tối đa trước khi OTP bị vô hiệu hóa. */
    maxAttempts: readNumber('OTP_MAX_ATTEMPTS', 5),
    /** Số lần gửi lại tối đa cho mỗi OTP. */
    maxResend: readNumber('OTP_MAX_RESEND', 3),
    /** Thời gian chờ tối thiểu giữa hai lần gửi lại (giây). */
    resendCooldownSeconds: readNumber('OTP_RESEND_COOLDOWN_SECONDS', 60),
  },
  seedAdmin: {
    /**
     * Tài khoản ADMIN mặc định: khi thay các biến này trong `.env` rồi khởi động
     * lại server, hệ thống tự đồng bộ (email, họ tên, mật khẩu) xuống CSDL.
     */
    email: readString('SEED_ADMIN_EMAIL', 'admin@jobhub.vn'),
    password: readString('SEED_ADMIN_PASSWORD', 'Admin@12345'),
    fullName: readString('SEED_ADMIN_NAME', 'Quản trị viên hệ thống'),
  },
} as const;
