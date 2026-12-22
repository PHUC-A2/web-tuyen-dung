import type { Transaction } from 'sequelize';
import type { Notification } from '@/models';
import { ApiError } from '@/lib/http';
import { NotificationRepository, UserRepository } from '@/repositories';
import type {
  NotificationDto,
  NotificationListDto,
  NotificationListQuery,
} from '@/types/notification';

/**
 * Nghiệp vụ thông báo (T16 — dùng chung). Cung cấp các hàm tạo thông báo theo sự kiện
 * nghiệp vụ với tiêu đề/nội dung tiếng Việt và liên kết điều hướng đúng chỗ.
 *
 * Khi một hành động gốc cần tính nguyên tử (ví dụ đổi trạng thái đơn + thông báo), truyền
 * `transaction` để thông báo được ghi cùng transaction.
 */

export const NOTIFICATION_TYPES = {
  APPLICATION_SUBMITTED: 'APPLICATION_SUBMITTED',
  APPLICATION_STATUS_CHANGED: 'APPLICATION_STATUS_CHANGED',
  APPLICATION_WITHDRAWN: 'APPLICATION_WITHDRAWN',
  INVITATION_RECEIVED: 'INVITATION_RECEIVED',
  INVITATION_RESPONDED: 'INVITATION_RESPONDED',
  INVITATION_CANCELLED: 'INVITATION_CANCELLED',
  COMPANY_VERIFICATION_APPROVED: 'COMPANY_VERIFICATION_APPROVED',
  COMPANY_VERIFICATION_REJECTED: 'COMPANY_VERIFICATION_REJECTED',
  COMPANY_VERIFICATION_PENDING: 'COMPANY_VERIFICATION_PENDING',
  JOB_APPROVED: 'JOB_APPROVED',
  JOB_REJECTED: 'JOB_REJECTED',
  JOB_SUBMISSION_PENDING: 'JOB_SUBMISSION_PENDING',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

/** Chuyển model Notification sang DTO trả về cho client. */
export function toNotificationDto(notification: Notification): NotificationDto {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    linkUrl: notification.linkUrl,
    isRead: notification.isRead,
    readAt: notification.readAt ? notification.readAt.toISOString() : null,
    createdAt: notification.createdAt.toISOString(),
  };
}

function toTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export class NotificationService {
  /** Tạo một thông báo; lỗi hệ thống ghi nhận qua console để không phá luồng nghiệp vụ chính. */
  static async notify(
    input: {
      userId: number;
      type: NotificationType;
      title: string;
      message: string;
      linkUrl?: string | null;
    },
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationRepository.create(
      {
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message,
        linkUrl: input.linkUrl ?? null,
      },
      transaction,
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Sự kiện ứng tuyển (T14)                                                 */
  /* ---------------------------------------------------------------------- */

  /** Thông báo cho sinh viên khi gửi đơn ứng tuyển thành công. */
  static async applicationSubmittedToStudent(
    studentId: number,
    jobTitle: string,
    applicationId: number,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: studentId,
        type: NOTIFICATION_TYPES.APPLICATION_SUBMITTED,
        title: 'Gửi đơn ứng tuyển thành công',
        message: `Bạn đã gửi đơn ứng tuyển cho vị trí “${jobTitle}”. Nhà tuyển dụng sẽ sớm phản hồi.`,
        linkUrl: `/applications?highlight=${applicationId}`,
      },
      transaction,
    );
  }

  /** Thông báo cho nhà tuyển dụng khi có ứng viên ứng tuyển vào tin của mình. */
  static async applicationSubmittedToEmployer(
    employerUserId: number,
    jobTitle: string,
    studentName: string,
    jobId: number,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: employerUserId,
        type: NOTIFICATION_TYPES.APPLICATION_SUBMITTED,
        title: 'Có ứng viên ứng tuyển',
        message: `${studentName} vừa ứng tuyển vào vị trí “${jobTitle}”.`,
        linkUrl: `/company/jobs/${jobId}/applicants`,
      },
      transaction,
    );
  }

  /** Thông báo cho sinh viên khi nhà tuyển dụng đổi trạng thái đơn ứng tuyển. */
  static async applicationStatusChangedToStudent(
    studentId: number,
    jobTitle: string,
    statusLabel: string,
    applicationId: number,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: studentId,
        type: NOTIFICATION_TYPES.APPLICATION_STATUS_CHANGED,
        title: 'Đơn ứng tuyển được cập nhật',
        message: `Đơn ứng tuyển vị trí “${jobTitle}” đã được chuyển sang trạng thái: ${statusLabel}.`,
        linkUrl: `/applications?highlight=${applicationId}`,
      },
      transaction,
    );
  }

  /** Thông báo cho nhà tuyển dụng khi sinh viên rút đơn ứng tuyển. */
  static async applicationWithdrawnToEmployer(
    employerUserId: number,
    jobTitle: string,
    studentName: string,
    jobId: number,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: employerUserId,
        type: NOTIFICATION_TYPES.APPLICATION_WITHDRAWN,
        title: 'Ứng viên đã rút đơn',
        message: `${studentName} đã rút đơn ứng tuyển vị trí “${jobTitle}”.`,
        linkUrl: `/company/jobs/${jobId}/applicants`,
      },
      transaction,
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Sự kiện lời mời ứng tuyển (T15)                                         */
  /* ---------------------------------------------------------------------- */

  /** Thông báo cho sinh viên khi nhận lời mời ứng tuyển. */
  static async invitationReceivedToStudent(
    studentId: number,
    companyName: string,
    jobTitle: string,
    invitationId: number,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: studentId,
        type: NOTIFICATION_TYPES.INVITATION_RECEIVED,
        title: 'Bạn nhận được lời mời ứng tuyển',
        message: `${companyName} mời bạn ứng tuyển vào vị trí “${jobTitle}”.`,
        linkUrl: `/invitations?highlight=${invitationId}`,
      },
      transaction,
    );
  }

  /** Thông báo cho nhà tuyển dụng khi sinh viên phản hồi lời mời. */
  static async invitationRespondedToEmployer(
    employerUserId: number,
    studentName: string,
    jobTitle: string,
    accepted: boolean,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: employerUserId,
        type: NOTIFICATION_TYPES.INVITATION_RESPONDED,
        title: accepted ? 'Lời mời được chấp nhận' : 'Lời mời bị từ chối',
        message: `${studentName} đã ${accepted ? 'chấp nhận' : 'từ chối'} lời mời ứng tuyển vị trí “${jobTitle}”.`,
        linkUrl: '/company/invitations',
      },
      transaction,
    );
  }

  /** Thông báo cho sinh viên khi nhà tuyển dụng thu hồi lời mời. */
  static async invitationCancelledToStudent(
    studentId: number,
    companyName: string,
    jobTitle: string,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: studentId,
        type: NOTIFICATION_TYPES.INVITATION_CANCELLED,
        title: 'Lời mời ứng tuyển đã bị thu hồi',
        message: `${companyName} đã thu hồi lời mời ứng tuyển vị trí “${jobTitle}”.`,
        linkUrl: '/invitations',
      },
      transaction,
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Sự kiện xác minh doanh nghiệp (T17.2)                                   */
  /* ---------------------------------------------------------------------- */

  /** Thông báo cho nhà tuyển dụng khi hồ sơ doanh nghiệp được xác minh hoặc bị từ chối. */
  static async companyVerificationResultToEmployer(
    employerUserId: number,
    companyName: string,
    approved: boolean,
    rejectionReason?: string | null,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: employerUserId,
        type: approved
          ? NOTIFICATION_TYPES.COMPANY_VERIFICATION_APPROVED
          : NOTIFICATION_TYPES.COMPANY_VERIFICATION_REJECTED,
        title: approved ? 'Doanh nghiệp đã được xác minh' : 'Yêu cầu xác minh bị từ chối',
        message: approved
          ? `Hồ sơ doanh nghiệp “${companyName}” đã được xác minh thành công.`
          : `Hồ sơ doanh nghiệp “${companyName}” chưa được xác minh. Lý do: ${
              rejectionReason?.trim() || 'Thông tin chưa đầy đủ.'
            }`,
        linkUrl: '/company/verification',
      },
      transaction,
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Sự kiện kiểm duyệt tin tuyển dụng (T18.1)                               */
  /* ---------------------------------------------------------------------- */

  /** Thông báo cho nhà tuyển dụng khi tin tuyển dụng được duyệt đăng hoặc bị từ chối. */
  static async jobModerationResultToEmployer(
    employerUserId: number,
    jobTitle: string,
    jobId: number,
    approved: boolean,
    rejectionReason?: string | null,
    transaction?: Transaction,
  ): Promise<void> {
    await NotificationService.notify(
      {
        userId: employerUserId,
        type: approved ? NOTIFICATION_TYPES.JOB_APPROVED : NOTIFICATION_TYPES.JOB_REJECTED,
        title: approved ? 'Tin tuyển dụng đã được duyệt' : 'Tin tuyển dụng bị từ chối',
        message: approved
          ? `Tin tuyển dụng “${jobTitle}” đã được kiểm duyệt và hiển thị công khai.`
          : `Tin tuyển dụng “${jobTitle}” chưa được duyệt. Lý do: ${
              rejectionReason?.trim() || 'Thông tin chưa đầy đủ.'
            }`,
        linkUrl: `/company/jobs/${jobId}/edit`,
      },
      transaction,
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Sự kiện chờ quản trị viên kiểm duyệt                                    */
  /* ---------------------------------------------------------------------- */

  /** Thông báo cho toàn bộ quản trị viên khi có tin tuyển dụng mới gửi duyệt (T08.2). */
  static async jobSubmittedToAdmins(
    jobTitle: string,
    jobId: number,
    transaction?: Transaction,
  ): Promise<void> {
    const adminIds = await UserRepository.listActiveIdsByRole('ADMIN');
    for (const adminId of adminIds) {
      await NotificationService.notify(
        {
          userId: adminId,
          type: NOTIFICATION_TYPES.JOB_SUBMISSION_PENDING,
          title: 'Tin tuyển dụng mới chờ duyệt',
          message: `Tin tuyển dụng “${jobTitle}” vừa được gửi và đang chờ kiểm duyệt.`,
          linkUrl: `/admin/jobs/${jobId}`,
        },
        transaction,
      );
    }
  }

  /** Thông báo cho toàn bộ quản trị viên khi có doanh nghiệp gửi yêu cầu xác minh (T07.2). */
  static async companyVerificationSubmittedToAdmins(
    companyName: string,
    companyId: number,
    transaction?: Transaction,
  ): Promise<void> {
    const adminIds = await UserRepository.listActiveIdsByRole('ADMIN');
    for (const adminId of adminIds) {
      await NotificationService.notify(
        {
          userId: adminId,
          type: NOTIFICATION_TYPES.COMPANY_VERIFICATION_PENDING,
          title: 'Yêu cầu xác minh doanh nghiệp mới',
          message: `Doanh nghiệp “${companyName}” vừa gửi yêu cầu xác minh hồ sơ.`,
          linkUrl: `/admin/companies/${companyId}`,
        },
        transaction,
      );
    }
  }

  /* ---------------------------------------------------------------------- */
  /* UC19 — Hiển thị & trạng thái đã đọc (T16.2)                             */
  /* ---------------------------------------------------------------------- */

  /** T16.2 — danh sách thông báo của người dùng kèm số chưa đọc và phân trang. */
  static async listMine(userId: number, query: NotificationListQuery): Promise<NotificationListDto> {
    const { rows, count } = await NotificationRepository.listByUser(userId, query);
    const unreadCount = await NotificationRepository.countUnread(userId);

    return {
      items: rows.map(toNotificationDto),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
      unreadCount,
    };
  }

  /** T16.2 — đánh dấu một thông báo đã đọc (chỉ thuộc về người dùng hiện tại). */
  static async markRead(userId: number, notificationId: number): Promise<NotificationDto> {
    const notification = await NotificationRepository.findById(notificationId, userId);
    if (!notification) {
      throw new ApiError(404, 'Không tìm thấy thông báo.');
    }

    if (!notification.isRead) {
      await NotificationRepository.markRead(notificationId, userId, new Date());
    }

    const updated = await NotificationRepository.findById(notificationId, userId);
    return toNotificationDto((updated ?? notification) as Notification);
  }

  /** T16.2 — đánh dấu tất cả thông báo của người dùng là đã đọc. */
  static async markAllRead(userId: number): Promise<{ updated: number }> {
    const updated = await NotificationRepository.markAllRead(userId, new Date());
    return { updated };
  }
}
