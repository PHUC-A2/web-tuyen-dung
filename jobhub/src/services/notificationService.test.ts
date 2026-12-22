import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T16 (Quản lý thông báo — UC19).
 * Mock NotificationRepository để kiểm thử việc sinh thông báo tiếng Việt đúng loại/liên kết,
 * cùng luồng đọc danh sách, đánh dấu đã đọc và đánh dấu tất cả đã đọc.
 */
vi.mock('@/repositories', () => ({
  NotificationRepository: {
    create: vi.fn(),
    listByUser: vi.fn(),
    countUnread: vi.fn(),
    findById: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
  UserRepository: { listActiveIdsByRole: vi.fn() },
}));

import { ApiError } from '@/lib/http';
import { NotificationRepository, UserRepository } from '@/repositories';
import { NotificationService, NOTIFICATION_TYPES, toNotificationDto } from './NotificationService';

function makeNotification(overrides: Record<string, unknown> = {}) {
  return {
    id: 11,
    userId: 7,
    type: NOTIFICATION_TYPES.APPLICATION_SUBMITTED,
    title: 'Gửi đơn ứng tuyển thành công',
    message: 'Nội dung',
    linkUrl: '/applications?highlight=5',
    isRead: false,
    readAt: null,
    createdAt: new Date('2026-02-03T08:00:00Z'),
    ...overrides,
  } as never;
}

async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('T16 — toNotificationDto', () => {
  it('chuyển model sang DTO với readAt/createdAt dạng ISO', () => {
    const dto = toNotificationDto(
      makeNotification({ readAt: new Date('2026-02-03T09:00:00Z') }) as never,
    );
    expect(dto.readAt).toBe('2026-02-03T09:00:00.000Z');
    expect(dto.createdAt).toBe('2026-02-03T08:00:00.000Z');
    expect(dto.isRead).toBe(false);
  });

  it('readAt null khi thông báo chưa đọc', () => {
    expect(toNotificationDto(makeNotification() as never).readAt).toBeNull();
  });
});

describe('T16.1 — sinh thông báo theo sự kiện', () => {
  it('notify tạo bản ghi với link_url mặc định null', async () => {
    await NotificationService.notify({
      userId: 7,
      type: NOTIFICATION_TYPES.APPLICATION_SUBMITTED,
      title: 'Tiêu đề',
      message: 'Nội dung',
    });

    expect(NotificationRepository.create).toHaveBeenCalledWith(
      {
        userId: 7,
        type: NOTIFICATION_TYPES.APPLICATION_SUBMITTED,
        title: 'Tiêu đề',
        message: 'Nội dung',
        linkUrl: null,
      },
      undefined,
    );
  });

  it('notify truyền transaction xuống repository khi cần ghi cùng transaction', async () => {
    const tx = { id: 'tx' } as never;
    await NotificationService.notify(
      { userId: 7, type: NOTIFICATION_TYPES.APPLICATION_SUBMITTED, title: 'T', message: 'M' },
      tx,
    );
    expect(NotificationRepository.create).toHaveBeenCalledWith(expect.anything(), tx);
  });

  it('applicationSubmittedToStudent: tiếng Việt + liên kết tới đơn ứng tuyển', async () => {
    await NotificationService.applicationSubmittedToStudent(7, 'Frontend Developer', 5);

    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.userId).toBe(7);
    expect(arg.message).toContain('Frontend Developer');
    expect(arg.linkUrl).toBe('/applications?highlight=5');
  });

  it('invitationReceivedToStudent: liên kết tới lời mời kèm highlight', async () => {
    await NotificationService.invitationReceivedToStudent(7, 'Acme', 'Backend Developer', 300);

    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.type).toBe(NOTIFICATION_TYPES.INVITATION_RECEIVED);
    expect(arg.message).toContain('Acme');
    expect(arg.linkUrl).toBe('/invitations?highlight=300');
  });

  it('companyVerificationResultToEmployer (duyệt): loại APPROVED và thông báo thành công', async () => {
    await NotificationService.companyVerificationResultToEmployer(9, 'Acme', true);

    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.type).toBe(NOTIFICATION_TYPES.COMPANY_VERIFICATION_APPROVED);
    expect(arg.message).toContain('Acme');
    expect(arg.linkUrl).toBe('/company/verification');
  });

  it('companyVerificationResultToEmployer (từ chối): loại REJECTED kèm lý do', async () => {
    await NotificationService.companyVerificationResultToEmployer(9, 'Acme', false, 'Thiếu mã số thuế');

    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.type).toBe(NOTIFICATION_TYPES.COMPANY_VERIFICATION_REJECTED);
    expect(arg.message).toContain('Thiếu mã số thuế');
  });

  it('companyVerificationResultToEmployer (từ chối không lý do): dùng thông điệp mặc định', async () => {
    await NotificationService.companyVerificationResultToEmployer(9, 'Acme', false, '   ');

    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.message).toContain('Thông tin chưa đầy đủ.');
  });

  it('jobModerationResultToEmployer: liên kết tới trang quản lý tin (route tồn tại)', async () => {
    await NotificationService.jobModerationResultToEmployer(9, 'Frontend Developer', 42, true);

    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.type).toBe(NOTIFICATION_TYPES.JOB_APPROVED);
    expect(arg.linkUrl).toBe('/company/jobs/42/edit');
  });

  it('jobSubmittedToAdmins: gửi cho mọi admin đang hoạt động kèm liên kết trang duyệt', async () => {
    vi.mocked(UserRepository.listActiveIdsByRole).mockResolvedValue([1, 2]);

    await NotificationService.jobSubmittedToAdmins('Frontend Developer', 42);

    expect(UserRepository.listActiveIdsByRole).toHaveBeenCalledWith('ADMIN');
    expect(NotificationRepository.create).toHaveBeenCalledTimes(2);
    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.userId).toBe(1);
    expect(arg.type).toBe(NOTIFICATION_TYPES.JOB_SUBMISSION_PENDING);
    expect(arg.message).toContain('Frontend Developer');
    expect(arg.linkUrl).toBe('/admin/jobs/42');
  });

  it('companyVerificationSubmittedToAdmins: gửi cho admin kèm liên kết chi tiết doanh nghiệp', async () => {
    vi.mocked(UserRepository.listActiveIdsByRole).mockResolvedValue([5]);

    await NotificationService.companyVerificationSubmittedToAdmins('Acme', 8);

    const arg = vi.mocked(NotificationRepository.create).mock.calls[0][0];
    expect(arg.userId).toBe(5);
    expect(arg.type).toBe(NOTIFICATION_TYPES.COMPANY_VERIFICATION_PENDING);
    expect(arg.linkUrl).toBe('/admin/companies/8');
  });
});

describe('T16.2 — NotificationService.listMine', () => {
  it('trả danh sách kèm số chưa đọc và phân trang', async () => {
    vi.mocked(NotificationRepository.listByUser).mockResolvedValue({
      rows: [makeNotification()],
      count: 1,
    } as never);
    vi.mocked(NotificationRepository.countUnread).mockResolvedValue(3);

    const result = await NotificationService.listMine(7, { page: 1, pageSize: 20 });

    expect(result.items).toHaveLength(1);
    expect(result.unreadCount).toBe(3);
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});

describe('T16.2 — NotificationService.markRead', () => {
  it('ném 404 khi thông báo không thuộc người dùng hiện tại', async () => {
    vi.mocked(NotificationRepository.findById).mockResolvedValue(null as never);
    await expectApiError(NotificationService.markRead(7, 11), 404);
  });

  it('không cập nhật lại khi thông báo đã đọc', async () => {
    vi.mocked(NotificationRepository.findById).mockResolvedValue(
      makeNotification({ isRead: true, readAt: new Date('2026-02-03T09:00:00Z') }),
    );

    const result = await NotificationService.markRead(7, 11);

    expect(NotificationRepository.markRead).not.toHaveBeenCalled();
    expect(result.isRead).toBe(true);
  });

  it('đánh dấu đã đọc và trả DTO mới nhất', async () => {
    vi.mocked(NotificationRepository.findById)
      .mockResolvedValueOnce(makeNotification({ isRead: false }))
      .mockResolvedValueOnce(makeNotification({ isRead: true, readAt: new Date('2026-02-03T10:00:00Z') }));

    const result = await NotificationService.markRead(7, 11);

    expect(NotificationRepository.markRead).toHaveBeenCalledWith(11, 7, expect.any(Date));
    expect(result.isRead).toBe(true);
    expect(result.readAt).toBe('2026-02-03T10:00:00.000Z');
  });
});

describe('T16.2 — NotificationService.markAllRead', () => {
  it('trả số lượng bản ghi đã cập nhật', async () => {
    vi.mocked(NotificationRepository.markAllRead).mockResolvedValue(4);

    const result = await NotificationService.markAllRead(7);

    expect(NotificationRepository.markAllRead).toHaveBeenCalledWith(7, expect.any(Date));
    expect(result.updated).toBe(4);
  });
});
