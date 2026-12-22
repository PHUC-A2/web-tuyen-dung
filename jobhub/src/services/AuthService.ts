import { env } from '@/lib/env';
import { ApiError } from '@/lib/http';
import { hashPassword, verifyPassword } from '@/lib/password';
import { hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '@/lib/jwt';
import {
  hasErrors,
  validateChangePasswordInput,
  validateEmailInput,
  validateLoginInput,
  validateRegisterInput,
  validateResetPasswordInput,
  validateVerifyEmailInput,
} from '@/lib/validation';
import { AuthSessionRepository, AuditLogRepository, UserRepository } from '@/repositories';
import { OtpService } from './OtpService';
import type { AuthSession, User } from '@/models';
import type { UserRole } from '@/types/enums';
import type { AuthTokenPair, PublicUser, RequestContext } from '@/types/auth';

/**
 * Nghiệp vụ xác thực & tài khoản (T03.1–T03.3):
 * đăng ký + xác thực email OTP, đăng nhập/đăng xuất JWT + HttpOnly Cookie,
 * quản lý phiên với refresh token rotation, quên/đặt lại mật khẩu.
 */

const REFRESH_TTL_MS = env.auth.refreshTokenTtlDays * 24 * 60 * 60 * 1000;

/** Chuyển model User sang dữ liệu an toàn trả về client. */
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    avatarUrl: user.avatarUrl,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
  };
}

/** Ghi nhật ký hoạt động; không được làm hỏng luồng nghiệp vụ chính. */
async function writeAuditLog(
  action: string,
  context: RequestContext,
  options: { userId?: number | null; entityId?: number | null; newValues?: object | null } = {},
): Promise<void> {
  try {
    await AuditLogRepository.create({
      userId: options.userId ?? null,
      action,
      entityType: 'user',
      entityId: options.entityId ?? null,
      newValues: options.newValues ?? null,
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });
  } catch (error) {
    console.error('[audit] Không ghi được audit log:', error);
  }
}

export interface LoginResult {
  user: PublicUser;
  tokens: AuthTokenPair;
}

export interface RefreshResult {
  user: PublicUser;
  sessionId: number;
  tokens: AuthTokenPair;
}

export class AuthService {
  /** Tạo phiên mới: lưu hash Refresh Token và cấp cặp Access + Refresh JWT. */
  private static async createSession(
    user: User,
    context: RequestContext,
  ): Promise<{ session: AuthSession; tokens: AuthTokenPair }> {
    const refreshToken = signRefreshToken({ sub: String(user.id) });
    const session = await AuthSessionRepository.create({
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    const accessToken = signAccessToken({
      sub: String(user.id),
      role: user.role,
      sid: String(session.id),
    });

    return { session, tokens: { accessToken, refreshToken } };
  }

  /* ----------------------------------- T03.1 ---------------------------------- */

  static async register(
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<{ email: string; role: UserRole }> {
    const { values, errors } = validateRegisterInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu đăng ký không hợp lệ.', errors);
    }

    const existing = await UserRepository.findByEmail(values.email);
    if (existing) {
      throw new ApiError(409, 'Email đã được sử dụng.', { email: 'Email này đã được đăng ký.' });
    }

    const passwordHash = await hashPassword(values.password);
    const user = await UserRepository.create({
      email: values.email,
      passwordHash,
      fullName: values.fullName,
      role: values.role,
      status: 'PENDING_EMAIL',
    });

    await OtpService.issueOtp(user, 'EMAIL_VERIFICATION', context);
    await writeAuditLog('AUTH_REGISTER', context, {
      userId: user.id,
      entityId: user.id,
      newValues: { email: user.email, role: user.role },
    });

    return { email: user.email, role: user.role };
  }

  static async verifyEmail(
    input: Record<string, unknown>,
  ): Promise<{ email: string; verified: boolean }> {
    const { values, errors } = validateVerifyEmailInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu không hợp lệ.', errors);
    }

    const user = await UserRepository.findByEmail(values.email);
    if (!user) {
      throw new ApiError(400, 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
    }

    // Đã xác thực trước đó: trả về thành công để người dùng không bị kẹt ở bước này.
    if (user.status === 'ACTIVE' && user.emailVerifiedAt) {
      return { email: user.email, verified: true };
    }

    const challenge = await OtpService.verifyOtp(user, 'EMAIL_VERIFICATION', values.code);

    const now = new Date();
    await UserRepository.markEmailVerified(user.id, now);
    await OtpService.consume(challenge.id);
    await writeAuditLog('AUTH_EMAIL_VERIFIED', { ipAddress: challenge.requestIp ?? undefined }, {
      userId: user.id,
      entityId: user.id,
    });

    return { email: user.email, verified: true };
  }

  static async resendOtp(
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<{ sent: boolean }> {
    const { values, errors } = validateEmailInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu không hợp lệ.', errors);
    }

    const purpose = input.purpose === 'PASSWORD_RESET' ? 'PASSWORD_RESET' : 'EMAIL_VERIFICATION';
    const user = await UserRepository.findByEmail(values.email);

    // Không tiết lộ email có tồn tại hay không.
    if (!user) {
      return { sent: true };
    }

    if (purpose === 'EMAIL_VERIFICATION' && user.status === 'ACTIVE' && user.emailVerifiedAt) {
      return { sent: true };
    }

    await OtpService.resendOtp(user, purpose, context);
    return { sent: true };
  }

  /* ----------------------------------- T03.2 ---------------------------------- */

  static async login(input: Record<string, unknown>, context: RequestContext): Promise<LoginResult> {
    const { values, errors } = validateLoginInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu đăng nhập không hợp lệ.', errors);
    }

    const invalidCredentials = new ApiError(401, 'Email hoặc mật khẩu không đúng.');
    const user = await UserRepository.findByEmail(values.email);

    if (!user) {
      await writeAuditLog('AUTH_LOGIN_FAILED', context, { newValues: { email: values.email } });
      throw invalidCredentials;
    }

    const passwordMatched = await verifyPassword(values.password, user.passwordHash);
    if (!passwordMatched) {
      await writeAuditLog('AUTH_LOGIN_FAILED', context, { userId: user.id, newValues: { email: values.email } });
      throw invalidCredentials;
    }

    if (user.status !== 'ACTIVE') {
      const message =
        user.status === 'PENDING_EMAIL'
          ? 'Tài khoản chưa được xác thực email. Vui lòng xác thực trước khi đăng nhập.'
          : 'Tài khoản đã bị khóa hoặc vô hiệu hóa. Vui lòng liên hệ quản trị viên.';
      await writeAuditLog('AUTH_LOGIN_BLOCKED', context, { userId: user.id, newValues: { status: user.status } });
      throw new ApiError(403, message);
    }

    const { tokens } = await AuthService.createSession(user, context);
    await UserRepository.updateLastLogin(user.id, new Date());
    await writeAuditLog('AUTH_LOGIN_SUCCESS', context, { userId: user.id });

    return { user: toPublicUser(user), tokens };
  }

  static async refresh(refreshToken: string | undefined, context: RequestContext): Promise<RefreshResult> {
    const invalidSession = new ApiError(401, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    const payload = verifyRefreshToken(refreshToken);

    if (!payload || !refreshToken) {
      throw invalidSession;
    }

    const session = await AuthSessionRepository.findByRefreshTokenHash(hashToken(refreshToken));
    const now = new Date();

    if (
      !session ||
      session.userId !== Number(payload.sub) ||
      session.revokedAt !== null ||
      session.expiresAt <= now
    ) {
      throw invalidSession;
    }

    const user = await UserRepository.findById(session.userId);
    if (!user || user.status !== 'ACTIVE') {
      await AuthSessionRepository.revoke(session.id, now);
      throw invalidSession;
    }

    // Rotate: cấp phiên mới và thu hồi phiên cũ, ghi nhận phiên thay thế.
    const { session: newSession, tokens } = await AuthService.createSession(user, context);
    await AuthSessionRepository.revoke(session.id, now, newSession.id);
    await AuthSessionRepository.touch(newSession.id, now);

    return { user: toPublicUser(user), sessionId: newSession.id, tokens };
  }

  static async logout(userId: number, sessionId: number, context: RequestContext): Promise<void> {
    await AuthSessionRepository.revoke(sessionId, new Date());
    await writeAuditLog('AUTH_LOGOUT', context, { userId });
  }

  static async logoutAll(userId: number, context: RequestContext): Promise<void> {
    await AuthSessionRepository.revokeAllByUserId(userId, new Date());
    await writeAuditLog('AUTH_LOGOUT_ALL', context, { userId });
  }

  /* ----------------------------------- T03.3 ---------------------------------- */

  static async changePassword(
    userId: number,
    currentSessionId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<{ changed: boolean }> {
    const { values, errors } = validateChangePasswordInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu không hợp lệ.', errors);
    }

    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new ApiError(401, 'Bạn cần đăng nhập để tiếp tục.');
    }

    const passwordMatched = await verifyPassword(values.currentPassword, user.passwordHash);
    if (!passwordMatched) {
      throw new ApiError(400, 'Mật khẩu hiện tại không đúng.', {
        currentPassword: 'Mật khẩu hiện tại không đúng.',
      });
    }

    const passwordHash = await hashPassword(values.newPassword);
    await UserRepository.updatePasswordHash(user.id, passwordHash);
    // Thu hồi các phiên khác, giữ phiên đang đăng nhập.
    await AuthSessionRepository.revokeAllExcept(user.id, currentSessionId, new Date());
    await writeAuditLog('AUTH_PASSWORD_CHANGED', context, { userId: user.id });

    return { changed: true };
  }

  static async forgotPassword(
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<{ sent: boolean }> {
    const { values, errors } = validateEmailInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu không hợp lệ.', errors);
    }

    const user = await UserRepository.findByEmail(values.email);
    // Luôn trả về thành công để không tiết lộ email có tồn tại hay không.
    if (user) {
      await OtpService.issueOtp(user, 'PASSWORD_RESET', context);
      await writeAuditLog('AUTH_PASSWORD_RESET_REQUESTED', context, { userId: user.id });
    }

    return { sent: true };
  }

  static async resetPassword(
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<{ reset: boolean }> {
    const { values, errors } = validateResetPasswordInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu không hợp lệ.', errors);
    }

    const user = await UserRepository.findByEmail(values.email);
    if (!user) {
      throw new ApiError(400, 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
    }

    const challenge = await OtpService.verifyOtp(user, 'PASSWORD_RESET', values.code);

    const passwordHash = await hashPassword(values.newPassword);
    await UserRepository.updatePasswordHash(user.id, passwordHash);
    await OtpService.consume(challenge.id);
    // Thu hồi toàn bộ phiên cũ để Refresh Token trước đó không còn dùng được.
    await AuthSessionRepository.revokeAllByUserId(user.id, new Date());
    await writeAuditLog('AUTH_PASSWORD_RESET', context, { userId: user.id });

    return { reset: true };
  }
}
