import { User } from '@/models';
import type { UserRole, UserStatus } from '@/types/enums';

/**
 * Repository cho bảng `users` — chỉ truy vấn CSDL, không chứa nghiệp vụ.
 */

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
}

export class UserRepository {
  static findByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email } });
  }

  static findById(id: number): Promise<User | null> {
    return User.findByPk(id);
  }

  static create(input: CreateUserInput): Promise<User> {
    return User.create({
      email: input.email,
      passwordHash: input.passwordHash,
      fullName: input.fullName,
      role: input.role,
      status: input.status,
    });
  }

  /** Ghi nhận thời điểm đăng nhập gần nhất (không chặn luồng đăng nhập). */
  static async updateLastLogin(id: number, at: Date): Promise<void> {
    await User.update({ lastLoginAt: at }, { where: { id } });
  }

  /** Đánh dấu email đã xác thực và chuyển tài khoản sang ACTIVE. */
  static async markEmailVerified(id: number, at: Date): Promise<void> {
    await User.update({ emailVerifiedAt: at, status: 'ACTIVE' }, { where: { id } });
  }

  static async updatePasswordHash(id: number, passwordHash: string): Promise<void> {
    await User.update({ passwordHash }, { where: { id } });
  }

  static async updateStatus(id: number, status: UserStatus): Promise<void> {
    await User.update({ status }, { where: { id } });
  }

  /**
   * Cập nhật thông tin hiển thị của hồ sơ (T04.1): họ tên, số điện thoại và ảnh đại diện.
   * `avatarUrl` chỉ được ghi khi được truyền vào (tránh ghi đè khi không đổi ảnh).
   */
  static async updateProfileInfo(
    id: number,
    input: { fullName: string; phone: string | null; avatarUrl?: string | null },
  ): Promise<void> {
    await User.update(
      {
        fullName: input.fullName,
        phone: input.phone,
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      },
      { where: { id } },
    );
  }
}
