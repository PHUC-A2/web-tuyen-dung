import type { Transaction } from 'sequelize';
import { NotificationRepository } from '@/repositories';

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
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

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
}
