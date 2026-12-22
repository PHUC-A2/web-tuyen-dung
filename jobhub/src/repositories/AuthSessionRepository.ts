import { Op } from 'sequelize';
import { AuthSession } from '@/models';

/**
 * Repository cho bảng `auth_sessions` — quản lý phiên đăng nhập và refresh token.
 * Chỉ giá trị băm của Refresh Token được lưu (`refresh_token_hash`).
 */

export interface CreateAuthSessionInput {
  userId: number;
  refreshTokenHash: string;
  expiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export class AuthSessionRepository {
  static create(input: CreateAuthSessionInput): Promise<AuthSession> {
    return AuthSession.create({
      userId: input.userId,
      refreshTokenHash: input.refreshTokenHash,
      expiresAt: input.expiresAt,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    });
  }

  static findById(id: number): Promise<AuthSession | null> {
    return AuthSession.findByPk(id);
  }

  static findByRefreshTokenHash(hash: string): Promise<AuthSession | null> {
    return AuthSession.findOne({ where: { refreshTokenHash: hash } });
  }

  static async touch(id: number, at: Date): Promise<void> {
    await AuthSession.update({ lastUsedAt: at }, { where: { id } });
  }

  /** Thu hồi một phiên; có thể ghi nhận phiên thay thế khi rotate refresh token. */
  static async revoke(id: number, revokedAt: Date, replacedBySessionId: number | null = null): Promise<void> {
    await AuthSession.update({ revokedAt, replacedBySessionId }, { where: { id } });
  }

  /** Thu hồi toàn bộ phiên còn hiệu lực của người dùng (đăng xuất tất cả / đổi mật khẩu). */
  static async revokeAllByUserId(userId: number, revokedAt: Date): Promise<void> {
    await AuthSession.update({ revokedAt }, { where: { userId, revokedAt: null } });
  }

  /** Thu hồi mọi phiên trừ phiên hiện tại (đổi mật khẩu khi đang đăng nhập). */
  static async revokeAllExcept(userId: number, exceptSessionId: number, revokedAt: Date): Promise<void> {
    await AuthSession.update(
      { revokedAt },
      { where: { userId, revokedAt: null, id: { [Op.ne]: exceptSessionId } } },
    );
  }
}
