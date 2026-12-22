import bcrypt from 'bcryptjs';

/**
 * Băm & kiểm tra mật khẩu và OTP bằng bcrypt.
 * Quy tắc bảo mật: không lưu mật khẩu/OTP dạng văn bản thuần (pttk-csdl.md mục 0).
 */
const SALT_ROUNDS = 10;

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export async function verifyPassword(plainPassword: string, passwordHash: string): Promise<boolean> {
  if (!passwordHash) return false;
  return bcrypt.compare(plainPassword, passwordHash);
}

/**
 * OTP chỉ được lưu dưới dạng băm. Dùng bcrypt vì OTP chỉ có 6 chữ số
 * (không gian giá trị nhỏ) nên cần hàm băm chậm để chống dò.
 */
export async function hashOtp(otpCode: string): Promise<string> {
  return bcrypt.hash(otpCode, SALT_ROUNDS);
}

export async function verifyOtp(otpCode: string, otpHash: string): Promise<boolean> {
  if (!otpHash) return false;
  return bcrypt.compare(otpCode, otpHash);
}
