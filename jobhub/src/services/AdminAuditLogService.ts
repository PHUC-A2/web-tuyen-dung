import { AuditLogRepository } from '@/repositories';
import type { AuditLog } from '@/models';
import type {
  AdminAuditLogListItemDto,
  AdminAuditLogListDto,
  AdminAuditLogListQuery,
} from '@/types/adminAuditLog';

/**
 * Nghiệp vụ nhật ký hoạt động (T20.2 — UC26, BR13).
 * Admin tra cứu nhật ký thao tác quan trọng kèm bộ lọc và phân trang.
 */

type AuditLogWithActor = AuditLog & {
  user?: { id: number; fullName: string; email: string } | null;
};

function toJsonObject(value: object | null): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null;
  return value as Record<string, unknown>;
}

function toListItem(log: AuditLogWithActor): AdminAuditLogListItemDto {
  return {
    id: log.id,
    userId: log.userId,
    userName: log.user?.fullName ?? null,
    userEmail: log.user?.email ?? null,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    ipAddress: log.ipAddress,
    oldValues: toJsonObject(log.oldValues),
    newValues: toJsonObject(log.newValues),
    createdAt: log.createdAt.toISOString(),
  };
}

export class AdminAuditLogService {
  /** Danh sách nhật ký kèm bộ lọc (action/entity/người thực hiện/thời gian) và phân trang. */
  static async list(query: AdminAuditLogListQuery): Promise<AdminAuditLogListDto> {
    const [{ rows, count }, actions, entityTypes, actors] = await Promise.all([
      AuditLogRepository.list(query),
      AuditLogRepository.listActions(),
      AuditLogRepository.listEntityTypes(),
      AuditLogRepository.listActors(),
    ]);

    return {
      items: rows.map((log) => toListItem(log as AuditLogWithActor)),
      filters: { actions, entityTypes, actors },
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
    };
  }
}
