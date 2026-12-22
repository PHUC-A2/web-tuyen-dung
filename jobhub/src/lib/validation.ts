import { USER_ROLES, type UserRole } from '@/types/enums';

/**
 * Kiểm tra dữ liệu biểu mẫu xác thực (dùng chung cho client và server).
 * Toàn bộ thông báo lỗi bằng tiếng Việt theo quy ước UI/UX của dự án.
 */

export type FieldErrors = Record<string, string>;

export interface ValidationResult<T> {
  values: T;
  errors: FieldErrors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PATTERN = /^\d{6}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value) && value.length <= 191;
}

/** Chính sách mật khẩu: tối thiểu 8 ký tự, có cả chữ và số. */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Mật khẩu phải có ít nhất 8 ký tự.';
  }
  if (password.length > 72) {
    return 'Mật khẩu không được vượt quá 72 ký tự.';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Mật khẩu phải bao gồm cả chữ và số.';
  }
  return null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/* -------------------------------------------------------------------------- */
/* Đăng ký (UC01)                                                             */
/* -------------------------------------------------------------------------- */

export interface RegisterValues {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}

export function validateRegisterInput(input: Record<string, unknown>): ValidationResult<RegisterValues> {
  const fullName = asString(input.fullName);
  const email = asString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';
  const role = asString(input.role).toUpperCase();

  const errors: FieldErrors = {};

  if (!fullName) {
    errors.fullName = 'Vui lòng nhập họ và tên.';
  } else if (fullName.length > 150) {
    errors.fullName = 'Họ và tên không được vượt quá 150 ký tự.';
  }

  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }

  if (!password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else {
    const strengthError = validatePasswordStrength(password);
    if (strengthError) errors.password = strengthError;
  }

  if (confirmPassword && confirmPassword !== password) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  }

  // Chỉ cho phép đăng ký Sinh viên hoặc Nhà tuyển dụng, không cho tự đăng ký Admin.
  const allowedRoles: UserRole[] = ['STUDENT', 'EMPLOYER'];
  if (!role || !USER_ROLES.includes(role as UserRole) || !allowedRoles.includes(role as UserRole)) {
    errors.role = 'Vui lòng chọn loại tài khoản.';
  }

  return {
    values: { fullName, email, password, role: (role as UserRole) || 'STUDENT' },
    errors,
  };
}

/* -------------------------------------------------------------------------- */
/* Đăng nhập (UC02)                                                           */
/* -------------------------------------------------------------------------- */

export interface LoginValues {
  email: string;
  password: string;
}

export function validateLoginInput(input: Record<string, unknown>): ValidationResult<LoginValues> {
  const email = asString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';

  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  if (!password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  }

  return { values: { email, password }, errors };
}

/* -------------------------------------------------------------------------- */
/* OTP                                                                        */
/* -------------------------------------------------------------------------- */

export interface VerifyEmailValues {
  email: string;
  code: string;
}

export function validateVerifyEmailInput(input: Record<string, unknown>): ValidationResult<VerifyEmailValues> {
  const email = asString(input.email).toLowerCase();
  const code = asString(input.code);

  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  if (!code) {
    errors.code = 'Vui lòng nhập mã OTP.';
  } else if (!OTP_PATTERN.test(code)) {
    errors.code = 'Mã OTP phải gồm 6 chữ số.';
  }

  return { values: { email, code }, errors };
}

export interface EmailValues {
  email: string;
}

export function validateEmailInput(input: Record<string, unknown>): ValidationResult<EmailValues> {
  const email = asString(input.email).toLowerCase();
  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  return { values: { email }, errors };
}

/* -------------------------------------------------------------------------- */
/* Đặt lại / đổi mật khẩu                                                     */
/* -------------------------------------------------------------------------- */

export interface ResetPasswordValues {
  email: string;
  code: string;
  newPassword: string;
}

export function validateResetPasswordInput(input: Record<string, unknown>): ValidationResult<ResetPasswordValues> {
  const email = asString(input.email).toLowerCase();
  const code = asString(input.code);
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';

  const errors: FieldErrors = {};
  if (!email) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không hợp lệ.';
  }
  if (!code) {
    errors.code = 'Vui lòng nhập mã OTP.';
  } else if (!OTP_PATTERN.test(code)) {
    errors.code = 'Mã OTP phải gồm 6 chữ số.';
  }
  if (!newPassword) {
    errors.newPassword = 'Vui lòng nhập mật khẩu mới.';
  } else {
    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) errors.newPassword = strengthError;
  }
  if (confirmPassword && confirmPassword !== newPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  }

  return { values: { email, code, newPassword }, errors };
}

export interface ChangePasswordValues {
  currentPassword: string;
  newPassword: string;
}

export function validateChangePasswordInput(input: Record<string, unknown>): ValidationResult<ChangePasswordValues> {
  const currentPassword = typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';

  const errors: FieldErrors = {};
  if (!currentPassword) {
    errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
  }
  if (!newPassword) {
    errors.newPassword = 'Vui lòng nhập mật khẩu mới.';
  } else {
    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) errors.newPassword = strengthError;
    else if (newPassword === currentPassword) {
      errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    }
  }
  if (confirmPassword && confirmPassword !== newPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  }

  return { values: { currentPassword, newPassword }, errors };
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
