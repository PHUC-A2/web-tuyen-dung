import type { Transaction } from 'sequelize';
import { ApplicationStatusHistory, User } from '@/models';

/**
 * Repository cho bảng `application_status_histories` (T14 — lịch sử chuyển trạng thái đơn
 * ứng tuyển, BR12). Mọi thay đổi trạng thái phải ghi một bản ghi trong cùng transaction.
 */

export interface CreateApplicationStatusHistoryInput {
  applicationId: number;
  changedBy: number;
  oldStatus: string | null;
  newStatus: string;
  note?: string | null;
}

export class ApplicationStatusHistoryRepository {
  static create(
    input: CreateApplicationStatusHistoryInput,
    transaction?: Transaction,
  ): Promise<ApplicationStatusHistory> {
    return ApplicationStatusHistory.create(
      {
        applicationId: input.applicationId,
        changedBy: input.changedBy,
        oldStatus: input.oldStatus,
        newStatus: input.newStatus,
        note: input.note ?? null,
      },
      { transaction },
    );
  }

  /** Lịch sử của một đơn theo thứ tự thời gian tăng dần (kèm tên người thay đổi). */
  static listByApplication(applicationId: number): Promise<ApplicationStatusHistory[]> {
    return ApplicationStatusHistory.findAll({
      where: { applicationId },
      include: [{ model: User, as: 'changer', attributes: ['id', 'fullName'] }],
      order: [
        ['createdAt', 'ASC'],
        ['id', 'ASC'],
      ],
    });
  }
}
