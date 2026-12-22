import { type Transaction, type WhereOptions } from 'sequelize';
import { Notification } from '@/models';
import type { NotificationListQuery } from '@/types/notification';

/**
 * Repository cho bảng `notifications` (T16 — Notification dùng chung cho các sự kiện ứng
 * tuyển/lời mời). Các Service nghiệp vụ chỉ cần gọi `create` khi phát sinh sự kiện; phần
 * đọc/đánh dấu đã đọc phục vụ UC19. Không chứa nghiệp vụ.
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

  /** T16.2 — danh sách thông báo của một người dùng, lọc trạng thái đã đọc & phân trang. */
  static listByUser(
    userId: number,
    query: NotificationListQuery,
  ): Promise<{ rows: Notification[]; count: number }> {
    const where: WhereOptions = { userId };
    if (query.isRead !== undefined) where.isRead = query.isRead;

    return Notification.findAndCountAll({
      where,
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    });
  }

  /** T16.2 — số thông báo chưa đọc (hiển thị badge trên chuông). */
  static countUnread(userId: number): Promise<number> {
    return Notification.count({ where: { userId, isRead: false } });
  }

  /** Chi tiết một thông báo thuộc về người dùng (chặn truy cập thông báo người khác). */
  static findById(id: number, userId: number): Promise<Notification | null> {
    return Notification.findOne({ where: { id, userId } });
  }

  /** T16.2 — đánh dấu một thông báo đã đọc; trả số bản ghi cập nhật. */
  static async markRead(id: number, userId: number, readAt: Date): Promise<number> {
    const [affected] = await Notification.update({ isRead: true, readAt }, { where: { id, userId } });
    return affected;
  }

  /** T16.2 — đánh dấu tất cả thông báo của người dùng là đã đọc; trả số bản ghi cập nhật. */
  static async markAllRead(userId: number, readAt: Date): Promise<number> {
    const [affected] = await Notification.update(
      { isRead: true, readAt },
      { where: { userId, isRead: false } },
    );
    return affected;
  }
}
