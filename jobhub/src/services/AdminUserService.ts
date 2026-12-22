import type { User } from '@/models';
import { ApiError } from '@/lib/http';
import { hasErrors, validateAdminUserUpdateInput } from '@/lib/validation';
import { AuditLogRepository, AuthSessionRepository, CompanyRepository, UserRepository } from '@/repositories';
import type {
  AdminUserCompanySummaryDto,
  AdminUserDetailDto,
  AdminUserListItemDto,
  AdminUserListDto,
  AdminUserListQuery,
} from '@/types/admin';
import type { RequestContext } from '@/types/auth';

/**
 * Nghiệp vụ quản trị tài khoản người dùng (T17.1 — UC20).
 *
 * - Danh sách/tìm kiếm/lọc theo vai trò & trạng thái, xem chi tiết.
 * - Khóa/mở khóa tài khoản (`LOCKED`/`ACTIVE`); không xóa vật lý (BR14).
 * - Chặn khóa "quản trị viên cuối cùng" (UC20 exception).
 * - Thu hồi toàn bộ phiên đăng nhập khi khóa; ghi `audit_logs` cho mọi thao tác (BR13).
 */

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function toTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** Chuyển model User sang DTO danh sách (không có mật khẩu/hash). */
export function toAdminUserListItemDto(user: User): AdminUserListItemDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role,
    status: user.status,
    emailVerifiedAt: toIso(user.emailVerifiedAt),
    lastLoginAt: toIso(user.lastLoginAt),
    createdAt: user.createdAt.toISOString(),
  };
}

/** Ghi nhật ký thao tác quản trị; lỗi nhật ký không được làm hỏng luồng nghiệp vụ chính (BR13). */
async function safeAudit(input: Parameters<typeof AuditLogRepository.create>[0]): Promise<void> {
  try {
    await AuditLogRepository.create(input);
  } catch (error) {
    console.error('[audit] Không ghi được audit log quản trị người dùng:', error);
  }
}

export class AdminUserService {
  /** T17.1 — danh sách người dùng kèm lọc vai trò/trạng thái, từ khóa và phân trang. */
  static async list(query: AdminUserListQuery): Promise<AdminUserListDto> {
    const { rows, count } = await UserRepository.list(query);
    return {
      items: rows.map(toAdminUserListItemDto),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** T17.1 — chi tiết tài khoản; kèm hồ sơ doanh nghiệp nếu là Employer. */
  static async getDetail(id: number): Promise<AdminUserDetailDto> {
    const user = await UserRepository.findById(id);
    if (!user) {
      throw new ApiError(404, 'Không tìm thấy tài khoản người dùng.');
    }

    let company: AdminUserCompanySummaryDto | null = null;
    if (user.role === 'EMPLOYER') {
      const record = await CompanyRepository.findByOwnerUserId(user.id);
      if (record) {
        company = {
          id: record.id,
          name: record.name,
          slug: record.slug,
          verificationStatus: record.verificationStatus,
        };
      }
    }

    return { ...toAdminUserListItemDto(user), company };
  }

  /** T17.1 — cập nhật thông tin được phép (họ tên, số điện thoại). */
  static async update(
    adminId: number,
    targetId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<AdminUserDetailDto> {
    const { values, errors } = validateAdminUserUpdateInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu cập nhật tài khoản không hợp lệ.', errors);
    }

    const target = await UserRepository.findById(targetId);
    if (!target) {
      throw new ApiError(404, 'Không tìm thấy tài khoản người dùng.');
    }

    await UserRepository.updateAdminInfo(targetId, { fullName: values.fullName, phone: values.phone });

    await safeAudit({
      userId: adminId,
      action: 'ADMIN_USER_UPDATED',
      entityType: 'user',
      entityId: targetId,
      oldValues: { fullName: target.fullName, phone: target.phone },
      newValues: { fullName: values.fullName, phone: values.phone },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminUserService.getDetail(targetId);
  }

  /** T17.1 — khóa tài khoản; chặn khóa quản trị viên cuối cùng & thu hồi toàn bộ phiên. */
  static async lock(adminId: number, targetId: number, context: RequestContext): Promise<AdminUserDetailDto> {
    const target = await UserRepository.findById(targetId);
    if (!target) {
      throw new ApiError(404, 'Không tìm thấy tài khoản người dùng.');
    }
    if (target.status === 'LOCKED') {
      throw new ApiError(409, 'Tài khoản đã bị khóa trước đó.');
    }

    if (target.role === 'ADMIN') {
      const usableAdmins = await UserRepository.countByRole('ADMIN', ['LOCKED', 'DISABLED']);
      if (usableAdmins <= 1) {
        throw new ApiError(409, 'Không thể khóa quản trị viên cuối cùng của hệ thống.');
      }
    }

    await UserRepository.updateStatus(targetId, 'LOCKED');
    await AuthSessionRepository.revokeAllByUserId(targetId, new Date());

    await safeAudit({
      userId: adminId,
      action: 'ADMIN_USER_LOCKED',
      entityType: 'user',
      entityId: targetId,
      oldValues: { status: target.status },
      newValues: { status: 'LOCKED' },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminUserService.getDetail(targetId);
  }

  /** T17.1 — mở khóa tài khoản đang ở trạng thái LOCKED. */
  static async unlock(adminId: number, targetId: number, context: RequestContext): Promise<AdminUserDetailDto> {
    const target = await UserRepository.findById(targetId);
    if (!target) {
      throw new ApiError(404, 'Không tìm thấy tài khoản người dùng.');
    }
    if (target.status !== 'LOCKED') {
      throw new ApiError(409, 'Tài khoản không ở trạng thái bị khóa.');
    }

    await UserRepository.updateStatus(targetId, 'ACTIVE');

    await safeAudit({
      userId: adminId,
      action: 'ADMIN_USER_UNLOCKED',
      entityType: 'user',
      entityId: targetId,
      oldValues: { status: 'LOCKED' },
      newValues: { status: 'ACTIVE' },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminUserService.getDetail(targetId);
  }
}
