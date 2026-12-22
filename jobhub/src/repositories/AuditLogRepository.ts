import { Op, type IncludeOptions, type Transaction, type WhereOptions } from 'sequelize';
import { AuditLog, User } from '@/models';
import type { AdminAuditLogActorDto, AdminAuditLogListQuery } from '@/types/adminAuditLog';

/**
 * Repository cho bảng `audit_logs` — nhật ký hoạt động quan trọng (BR13).
 * Ngoài việc ghi log (`create`), hỗ trợ tra cứu danh sách kèm lọc & phân trang (T20.2 — UC26).
 */

export interface CreateAuditLogInput {
  userId?: number | null;
  action: string;
  entityType?: string | null;
  entityId?: number | null;
  oldValues?: object | null;
  newValues?: object | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

const ACTOR_INCLUDE: IncludeOptions = {
  model: User,
  as: 'user',
  attributes: ['id', 'fullName', 'email'],
};

export class AuditLogRepository {
  static create(input: CreateAuditLogInput, transaction?: Transaction): Promise<AuditLog> {
    return AuditLog.create(
      {
        userId: input.userId ?? null,
        action: input.action,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        oldValues: input.oldValues ?? null,
        newValues: input.newValues ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      },
      { transaction },
    );
  }

  /** Danh sách nhật ký kèm người thực hiện; lọc theo user/action/entity/khoảng thời gian. */
  static list(query: AdminAuditLogListQuery): Promise<{ rows: AuditLog[]; count: number }> {
    const conditions: WhereOptions[] = [];
    if (query.userId) conditions.push({ userId: query.userId });
    if (query.action) conditions.push({ action: query.action });
    if (query.entityType) conditions.push({ entityType: query.entityType });
    if (query.from) conditions.push({ createdAt: { [Op.gte]: new Date(`${query.from}T00:00:00.000`) } });
    if (query.to) conditions.push({ createdAt: { [Op.lte]: new Date(`${query.to}T23:59:59.999`) } });

    return AuditLog.findAndCountAll({
      where: conditions.length > 0 ? { [Op.and]: conditions } : {},
      include: [ACTOR_INCLUDE],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  /** Danh sách hành động đã từng được ghi nhận (dùng cho bộ lọc). */
  static async listActions(): Promise<string[]> {
    const rows = (await AuditLog.findAll({
      attributes: ['action'],
      group: ['action'],
      order: [['action', 'ASC']],
      raw: true,
    })) as unknown as Array<{ action: string }>;
    return rows.map((row) => row.action);
  }

  /** Danh sách loại đối tượng đã từng được ghi nhận (dùng cho bộ lọc). */
  static async listEntityTypes(): Promise<string[]> {
    const rows = (await AuditLog.findAll({
      attributes: ['entityType'],
      where: { entityType: { [Op.ne]: null } },
      group: ['entityType'],
      order: [['entityType', 'ASC']],
      raw: true,
    })) as unknown as Array<{ entityType: string | null }>;
    return rows.map((row) => row.entityType).filter((value): value is string => Boolean(value));
  }

  /** Danh sách người dùng từng thực hiện thao tác được ghi nhật ký (dùng cho bộ lọc). */
  static async listActors(): Promise<AdminAuditLogActorDto[]> {
    const rows = (await AuditLog.findAll({
      attributes: ['userId'],
      where: { userId: { [Op.ne]: null } },
      group: ['userId'],
      raw: true,
    })) as unknown as Array<{ userId: number | null }>;

    const ids = rows
      .map((row) => Number(row.userId))
      .filter((id) => Number.isInteger(id) && id > 0);
    if (ids.length === 0) return [];

    const users = await User.findAll({
      where: { id: ids },
      attributes: ['id', 'fullName', 'email'],
      order: [['fullName', 'ASC']],
    });
    return users.map((user) => ({ id: user.id, fullName: user.fullName, email: user.email }));
  }
}
