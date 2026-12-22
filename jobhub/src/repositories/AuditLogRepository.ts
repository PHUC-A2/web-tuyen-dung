import { AuditLog } from '@/models';
import type { Transaction } from 'sequelize';

/**
 * Repository cho bảng `audit_logs` — nhật ký hoạt động quan trọng (BR13).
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
}
