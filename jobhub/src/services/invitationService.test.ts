import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T15.2/T15.3 (Gửi & phản hồi lời mời — UC17/UC18).
 * Mock Repository + transaction để kiểm thử nghiệp vụ mà không cần CSDL thật; xác nhận
 * BR10 (lời mời luôn gắn một tin đang hoạt động), BR11 (chấp nhận ≠ được tuyển) và chặn
 * gửi trùng lời mời đang chờ phản hồi.
 */
vi.mock('@/lib/database', () => ({
  sequelize: { transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback({})) },
}));

vi.mock('@/repositories', () => ({
  CandidateRepository: { listWithRelationsByIds: vi.fn() },
  CompanyRepository: { findByOwnerUserId: vi.fn(), findById: vi.fn() },
  InvitationRepository: {
    findById: vi.fn(),
    findPendingByJobAndStudent: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    listByEmployer: vi.fn(),
    listByStudent: vi.fn(),
  },
  JobRepository: { findOwnedById: vi.fn() },
  UserRepository: { findById: vi.fn() },
}));

vi.mock('./NotificationService', () => ({
  NotificationService: {
    invitationReceivedToStudent: vi.fn(),
    invitationRespondedToEmployer: vi.fn(),
    invitationCancelledToStudent: vi.fn(),
  },
}));

import { ApiError } from '@/lib/http';
import {
  CandidateRepository,
  CompanyRepository,
  InvitationRepository,
  JobRepository,
  UserRepository,
} from '@/repositories';
import { InvitationService } from './InvitationService';
import { NotificationService } from './NotificationService';

async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

function makeJob(overrides: Record<string, unknown> = {}) {
  const now = new Date('2026-02-01T00:00:00Z');
  return {
    id: 21,
    companyId: 5,
    slug: 'frontend-dev',
    title: 'Frontend Developer',
    industryId: 3,
    employmentType: 'FULL_TIME',
    jobLevel: 'JUNIOR',
    workMode: 'ONSITE',
    salaryMin: '10000000',
    salaryMax: '15000000',
    salaryCurrency: 'VND',
    isSalaryNegotiable: false,
    location: 'Hà Nội',
    province: 'Hà Nội',
    deadline: '2099-12-31',
    status: 'PUBLISHED',
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
    company: {
      id: 5,
      name: 'Acme',
      slug: 'acme',
      logoUrl: null,
      province: 'Hà Nội',
      verificationStatus: 'VERIFIED',
    },
    industry: { id: 3, name: 'IT' },
    jobSkills: [],
    jobMajors: [],
    ...overrides,
  } as never;
}

function makeInvitation(overrides: Record<string, unknown> = {}) {
  const now = new Date('2026-02-02T00:00:00Z');
  return {
    id: 300,
    jobId: 21,
    studentId: 7,
    employerUserId: 9,
    message: 'Mời bạn ứng tuyển',
    status: 'PENDING',
    expiresAt: new Date('2099-01-01T00:00:00Z'),
    respondedAt: null,
    createdAt: now,
    updatedAt: now,
    job: makeJob(),
    student: { id: 7, fullName: 'Nguyễn Văn A', avatarUrl: null },
    ...overrides,
  } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('T15.2 — InvitationService.create', () => {
  it('gửi lời mời thành công: tạo PENDING và thông báo cho sinh viên', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob());
    vi.mocked(UserRepository.findById).mockResolvedValue({
      id: 7,
      role: 'STUDENT',
      fullName: 'Nguyễn Văn A',
      avatarUrl: null,
    } as never);
    vi.mocked(InvitationRepository.findPendingByJobAndStudent).mockResolvedValue(null as never);
    vi.mocked(CompanyRepository.findById).mockResolvedValue({ id: 5, name: 'Acme' } as never);
    vi.mocked(InvitationRepository.create).mockResolvedValue({ id: 300 } as never);
    vi.mocked(InvitationRepository.findById).mockResolvedValue(makeInvitation());
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([] as never);

    const result = await InvitationService.create(9, {
      studentId: 7,
      jobId: 21,
      message: 'Mời bạn ứng tuyển',
    });

    expect(result.id).toBe(300);
    expect(result.status).toBe('PENDING');
    expect(result.candidate.userId).toBe(7);
    expect(NotificationService.invitationReceivedToStudent).toHaveBeenCalled();
  });

  it('ném 422 khi thiếu ứng viên hoặc tin tuyển dụng', async () => {
    await expectApiError(InvitationService.create(9, {}), 422);
  });

  it('ném 404 khi nhà tuyển dụng chưa có hồ sơ doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null as never);
    await expectApiError(InvitationService.create(9, { studentId: 7, jobId: 21 }), 404);
  });

  it('ném 409 khi tin chưa công khai hoặc đã hết hạn (BR10)', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);

    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ status: 'DRAFT' }));
    await expectApiError(InvitationService.create(9, { studentId: 7, jobId: 21 }), 409);

    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ deadline: '2000-01-01' }));
    await expectApiError(InvitationService.create(9, { studentId: 7, jobId: 21 }), 409);
  });

  it('ném 404 khi ứng viên không tồn tại hoặc không phải sinh viên', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob());

    vi.mocked(UserRepository.findById).mockResolvedValue(null as never);
    await expectApiError(InvitationService.create(9, { studentId: 7, jobId: 21 }), 404);

    vi.mocked(UserRepository.findById).mockResolvedValue({ id: 7, role: 'EMPLOYER' } as never);
    await expectApiError(InvitationService.create(9, { studentId: 7, jobId: 21 }), 404);
  });

  it('chặn gửi trùng: 409 khi đã có lời mời đang chờ phản hồi', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob());
    vi.mocked(UserRepository.findById).mockResolvedValue({ id: 7, role: 'STUDENT' } as never);
    vi.mocked(InvitationRepository.findPendingByJobAndStudent).mockResolvedValue({ id: 999 } as never);

    await expectApiError(InvitationService.create(9, { studentId: 7, jobId: 21 }), 409);
  });

  it('ném 403 khi doanh nghiệp bị khóa', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5, status: 'LOCKED' } as never);

    await expectApiError(InvitationService.create(9, { studentId: 7, jobId: 21 }), 403);
    expect(InvitationRepository.create).not.toHaveBeenCalled();
  });
});

describe('T15.2 — InvitationService.listSent', () => {
  it('trả danh sách lời mời đã gửi kèm phân trang', async () => {
    vi.mocked(InvitationRepository.listByEmployer).mockResolvedValue({
      rows: [makeInvitation()],
      count: 1,
    } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([
      { id: 7, fullName: 'Nguyễn Văn A', avatarUrl: null },
    ] as never);

    const result = await InvitationService.listSent(9, { page: 1, pageSize: 10 });

    expect(result.items[0].id).toBe(300);
    expect(result.items[0].candidate.userId).toBe(7);
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});

describe('T15.2 — InvitationService.cancel', () => {
  it('thu hồi thành công: chuyển CANCELLED và thông báo sinh viên', async () => {
    vi.mocked(InvitationRepository.findById)
      .mockResolvedValueOnce(makeInvitation({ status: 'PENDING' }))
      .mockResolvedValueOnce(makeInvitation({ status: 'CANCELLED' }));
    vi.mocked(CompanyRepository.findById).mockResolvedValue({ id: 5, name: 'Acme' } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([] as never);
    vi.mocked(UserRepository.findById).mockResolvedValue({
      id: 7,
      fullName: 'Nguyễn Văn A',
      avatarUrl: null,
    } as never);

    const result = await InvitationService.cancel(9, 300);

    expect(result.status).toBe('CANCELLED');
    expect(InvitationRepository.updateStatus).toHaveBeenCalledWith(
      300,
      expect.objectContaining({ status: 'CANCELLED' }),
      expect.anything(),
    );
    expect(NotificationService.invitationCancelledToStudent).toHaveBeenCalled();
  });

  it('ném 404 khi lời mời không tồn tại hoặc không thuộc nhà tuyển dụng', async () => {
    vi.mocked(InvitationRepository.findById).mockResolvedValue(null as never);
    await expectApiError(InvitationService.cancel(9, 300), 404);

    vi.mocked(InvitationRepository.findById).mockResolvedValue(
      makeInvitation({ employerUserId: 99 }),
    );
    await expectApiError(InvitationService.cancel(9, 300), 404);
  });

  it('ném 409 khi lời mời không còn chờ phản hồi', async () => {
    vi.mocked(InvitationRepository.findById).mockResolvedValue(makeInvitation({ status: 'ACCEPTED' }));
    await expectApiError(InvitationService.cancel(9, 300), 409);
  });
});

describe('T15.3 — InvitationService.listReceived', () => {
  it('trả danh sách lời mời sinh viên nhận được', async () => {
    vi.mocked(InvitationRepository.listByStudent).mockResolvedValue({
      rows: [makeInvitation()],
      count: 1,
    } as never);

    const result = await InvitationService.listReceived(7, { page: 1, pageSize: 10 });

    expect(result.items[0].id).toBe(300);
    expect(result.items[0].companyName).toBe('Acme');
    expect(result.total).toBe(1);
  });
});

describe('T15.3 — InvitationService.respond', () => {
  it('chấp nhận lời mời: chuyển ACCEPTED, ghi responded_at và thông báo (BR11)', async () => {
    vi.mocked(InvitationRepository.findById)
      .mockResolvedValueOnce(makeInvitation({ status: 'PENDING' }))
      .mockResolvedValueOnce(makeInvitation({ status: 'ACCEPTED', respondedAt: new Date() }));
    vi.mocked(UserRepository.findById).mockResolvedValue({ id: 7, fullName: 'Nguyễn Văn A' } as never);

    const result = await InvitationService.respond(7, 300, { action: 'ACCEPT' });

    expect(result.status).toBe('ACCEPTED');
    expect(InvitationRepository.updateStatus).toHaveBeenCalledWith(
      300,
      expect.objectContaining({ status: 'ACCEPTED' }),
      expect.anything(),
    );
    expect(NotificationService.invitationRespondedToEmployer).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      true,
      expect.anything(),
    );
  });

  it('từ chối lời mời: chuyển DECLINED và thông báo nhà tuyển dụng', async () => {
    vi.mocked(InvitationRepository.findById)
      .mockResolvedValueOnce(makeInvitation({ status: 'PENDING' }))
      .mockResolvedValueOnce(makeInvitation({ status: 'DECLINED', respondedAt: new Date() }));
    vi.mocked(UserRepository.findById).mockResolvedValue({ id: 7, fullName: 'Nguyễn Văn A' } as never);

    const result = await InvitationService.respond(7, 300, { action: 'DECLINE' });

    expect(result.status).toBe('DECLINED');
    expect(NotificationService.invitationRespondedToEmployer).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      false,
      expect.anything(),
    );
  });

  it('ném 422 khi hành động phản hồi không hợp lệ', async () => {
    await expectApiError(InvitationService.respond(7, 300, { action: 'MAYBE' }), 422);
  });

  it('ném 404 khi lời mời không thuộc sinh viên đang đăng nhập', async () => {
    vi.mocked(InvitationRepository.findById).mockResolvedValue(makeInvitation({ studentId: 8 }));
    await expectApiError(InvitationService.respond(7, 300, { action: 'ACCEPT' }), 404);
  });

  it('ném 409 khi lời mời đã được phản hồi', async () => {
    vi.mocked(InvitationRepository.findById).mockResolvedValue(makeInvitation({ status: 'ACCEPTED' }));
    await expectApiError(InvitationService.respond(7, 300, { action: 'ACCEPT' }), 409);
  });

  it('ném 409 khi lời mời đã hết hạn phản hồi', async () => {
    vi.mocked(InvitationRepository.findById).mockResolvedValue(
      makeInvitation({ status: 'PENDING', expiresAt: new Date(Date.now() - 60_000) }),
    );
    await expectApiError(InvitationService.respond(7, 300, { action: 'ACCEPT' }), 409);
  });
});
