import { Op, type WhereOptions } from 'sequelize';
import { User } from '@/models';
import type { UserRole, UserStatus } from '@/types/enums';
import type { AdminUserListQuery } from '@/types/admin';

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

  /* ---------------------------------------------------------------------- */
  /* T17.1 — Quản trị tài khoản người dùng (UC20)                           */
  /* ---------------------------------------------------------------------- */

  /** Danh sách người dùng cho admin: lọc theo vai trò/trạng thái và tìm theo tên/email. */
  static list(query: AdminUserListQuery): Promise<{ rows: User[]; count: number }> {
    const conditions: WhereOptions[] = [];
    if (query.role) conditions.push({ role: query.role });
    if (query.status) conditions.push({ status: query.status });
    if (query.keyword) {
      const pattern = `%${query.keyword}%`;
      conditions.push({
        [Op.or]: [{ fullName: { [Op.like]: pattern } }, { email: { [Op.like]: pattern } }],
      });
    }

    return User.findAndCountAll({
      where: conditions.length > 0 ? { [Op.and]: conditions } : {},
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    });
  }

  /** Đếm số tài khoản theo vai trò, loại trừ một số trạng thái (dùng chặn khóa admin cuối — UC20). */
  static countByRole(role: UserRole, excludedStatuses: UserStatus[] = []): Promise<number> {
    const where: WhereOptions = { role };
    if (excludedStatuses.length > 0) where.status = { [Op.notIn]: excludedStatuses };
    return User.count({ where });
  }

  /** Id các tài khoản đang hoạt động theo vai trò (dùng gửi thông báo cho admin — T16). */
  static async listActiveIdsByRole(role: UserRole): Promise<number[]> {
    const rows = await User.findAll({ where: { role, status: 'ACTIVE' }, attributes: ['id'] });
    return rows.map((row) => row.id);
  }

  /** Cập nhật thông tin hiển thị được phép chỉnh sửa bởi admin (họ tên, số điện thoại). */
  static async updateAdminInfo(id: number, input: { fullName: string; phone: string | null }): Promise<void> {
    await User.update({ fullName: input.fullName, phone: input.phone }, { where: { id } });
  }
}
