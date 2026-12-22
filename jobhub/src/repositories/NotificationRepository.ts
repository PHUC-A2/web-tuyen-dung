import type { Transaction } from 'sequelize';
import { Notification } from '@/models';

/**
 * Repository cho bảng `notifications` (T16 — Notification dùng chung cho các sự kiện ứng
 * tuyển/lời mời). Các Service nghiệp vụ chỉ cần gọi `create` khi phát sinh sự kiện; không
 * chứa nghiệp vụ.
 */

export interface CreateNotificationInput {
  userId: number;
  type: string;
  title: string;
  message: string;
  linkUrl?: string | null;
}

export class NotificationRepository {
  static create(input: CreateNotificationInput, transaction?: Transaction): Promise<Notification> {
    return Notification.create(
      {
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message,
        linkUrl: input.linkUrl ?? null,
      },
      { transaction },
    );
  }
}
