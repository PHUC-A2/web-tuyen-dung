import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T14 (Ứng tuyển & quản lý trạng thái — UC14/UC15).
 * Mock Repository + transaction để kiểm thử nghiệp vụ mà không cần CSDL thật; xác nhận
 * BR05 (chặn ứng tuyển trùng), BR12 (luôn ghi lịch sử) và BR03 (chỉ chủ tin quản lý).
 */
vi.mock('@/lib/database', () => ({
  sequelize: { transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback({})) },
}));

vi.mock('@/repositories', () => ({
  ApplicationRepository: {
    findByJobAndStudent: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    listByStudent: vi.fn(),
    listByJob: vi.fn(),
    listByJobIds: vi.fn(),
    findDetailById: vi.fn(),
  },
  ApplicationStatusHistoryRepository: { create: vi.fn(), listByApplication: vi.fn() },
  CandidateRepository: { listWithRelationsByIds: vi.fn() },
  CompanyRepository: { findByOwnerUserId: vi.fn(), findById: vi.fn() },
  JobRepository: { findById: vi.fn(), findOwnedById: vi.fn(), listIdsByCompany: vi.fn() },
  ResumeRepository: { findById: vi.fn(), listByStudent: vi.fn() },
  UserRepository: { findById: vi.fn() },
}));

vi.mock('./NotificationService', () => ({
  NotificationService: {
    applicationSubmittedToStudent: vi.fn(),
    applicationSubmittedToEmployer: vi.fn(),
    applicationWithdrawnToEmployer: vi.fn(),
    applicationStatusChangedToStudent: vi.fn(),
  },
}));

import { ApiError } from '@/lib/http';
import {
  ApplicationRepository,
  ApplicationStatusHistoryRepository,
  CandidateRepository,
  CompanyRepository,
  JobRepository,
  ResumeRepository,
  UserRepository,
} from '@/repositories';
import { ApplicationService } from './ApplicationService';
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

function makeApplication(overrides: Record<string, unknown> = {}) {
  const now = new Date('2026-02-02T00:00:00Z');
  return {
    id: 100,
    jobId: 21,
    studentId: 7,
    resumeId: 3,
    coverLetter: 'Xin chào',
    status: 'SUBMITTED',
    appliedAt: now,
    updatedAt: now,
    job: makeJob(),
    resume: { id: 3, title: 'CV chính' },
    student: { id: 7, fullName: 'Nguyễn Văn A', avatarUrl: null },
    ...overrides,
  } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  // Mặc định không nạp được thẻ ứng viên đầy đủ → mapper dùng dữ liệu `student` tối thiểu.
  vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([] as never);
});

describe('T14.1 — ApplicationService.apply', () => {
  it('ứng tuyển thành công: tạo đơn SUBMITTED, ghi lịch sử và thông báo 2 bên', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob());
    vi.mocked(ApplicationRepository.findByJobAndStudent).mockResolvedValue(null as never);
    vi.mocked(ResumeRepository.findById).mockResolvedValue({ id: 3, studentId: 7, status: 'ACTIVE' } as never);
    vi.mocked(UserRepository.findById).mockResolvedValue({ id: 7, fullName: 'Nguyễn Văn A' } as never);
    vi.mocked(CompanyRepository.findById).mockResolvedValue({ id: 5, ownerUserId: 99 } as never);
    vi.mocked(ApplicationRepository.create).mockResolvedValue({ id: 100 } as never);
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication());

    const result = await ApplicationService.apply(7, { jobId: 21, resumeId: 3 });

    expect(result.id).toBe(100);
    expect(result.status).toBe('SUBMITTED');
    expect(result.job.title).toBe('Frontend Developer');
    expect(ApplicationStatusHistoryRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ applicationId: 100, newStatus: 'SUBMITTED', oldStatus: null }),
      expect.anything(),
    );
    expect(NotificationService.applicationSubmittedToStudent).toHaveBeenCalled();
    expect(NotificationService.applicationSubmittedToEmployer).toHaveBeenCalled();
  });

  it('ném 404 khi không tìm thấy tin tuyển dụng', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(null as never);
    await expectApiError(ApplicationService.apply(7, { jobId: 21 }), 404);
  });

  it('ném 409 khi tin chưa công khai hoặc đã hết hạn', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob({ status: 'DRAFT' }));
    await expectApiError(ApplicationService.apply(7, { jobId: 21 }), 409);

    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob({ deadline: '2000-01-01' }));
    await expectApiError(ApplicationService.apply(7, { jobId: 21 }), 409);
  });

  it('chặn ứng tuyển trùng (BR05): 409 khi đã có đơn cho tin này', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob());
    vi.mocked(ApplicationRepository.findByJobAndStudent).mockResolvedValue({ id: 999 } as never);

    await expectApiError(ApplicationService.apply(7, { jobId: 21 }), 409);
  });

  it('ném 422 khi dữ liệu ứng tuyển thiếu tin', async () => {
    await expectApiError(ApplicationService.apply(7, {}), 422);
  });

  it('ném 422 khi CV không thuộc quyền hoặc không hoạt động', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob());
    vi.mocked(ApplicationRepository.findByJobAndStudent).mockResolvedValue(null as never);
    vi.mocked(ResumeRepository.findById).mockResolvedValue({ id: 3, studentId: 8, status: 'ACTIVE' } as never);

    await expectApiError(ApplicationService.apply(7, { jobId: 21, resumeId: 3 }), 422);
  });
});

describe('T14.2 — ApplicationService.listMine / withdraw', () => {
  it('trả danh sách đơn của sinh viên kèm phân trang', async () => {
    vi.mocked(ApplicationRepository.listByStudent).mockResolvedValue({ rows: [makeApplication()], count: 1 } as never);

    const result = await ApplicationService.listMine(7, { page: 1, pageSize: 10 });

    expect(result.items[0].id).toBe(100);
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });

  it('rút đơn thành công: chuyển WITHDRAWN và ghi lịch sử (BR12)', async () => {
    vi.mocked(ApplicationRepository.findDetailById)
      .mockResolvedValueOnce(makeApplication({ status: 'REVIEWING' }))
      .mockResolvedValueOnce(makeApplication({ status: 'WITHDRAWN' }));
    vi.mocked(CompanyRepository.findById).mockResolvedValue({ id: 5, ownerUserId: 99 } as never);

    const result = await ApplicationService.withdraw(7, 100);

    expect(result.status).toBe('WITHDRAWN');
    expect(ApplicationStatusHistoryRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ oldStatus: 'REVIEWING', newStatus: 'WITHDRAWN' }),
      expect.anything(),
    );
  });

  it('ném 404 khi đơn không thuộc sinh viên đang đăng nhập', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication({ studentId: 8 }));
    await expectApiError(ApplicationService.withdraw(7, 100), 404);
  });

  it('ném 409 khi đơn đã rút hoặc đã kết thúc', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication({ status: 'WITHDRAWN' }));
    await expectApiError(ApplicationService.withdraw(7, 100), 409);

    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication({ status: 'ACCEPTED' }));
    await expectApiError(ApplicationService.withdraw(7, 100), 409);
  });
});

describe('T14.3 — ApplicationService.listManaged', () => {
  it('ném 404 khi nhà tuyển dụng chưa có hồ sơ doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null as never);
    await expectApiError(ApplicationService.listManaged(9, { page: 1, pageSize: 10 }), 404);
  });

  it('trả danh sách ứng viên thuộc doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);
    vi.mocked(JobRepository.listIdsByCompany).mockResolvedValue([21] as never);
    vi.mocked(ApplicationRepository.listByJobIds).mockResolvedValue({ rows: [makeApplication()], count: 1 } as never);

    const result = await ApplicationService.listManaged(9, { page: 1, pageSize: 10 });

    expect(result.items[0].candidate.userId).toBe(7);
    expect(result.total).toBe(1);
  });

  it('ném 404 khi lọc theo tin không thuộc doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);
    vi.mocked(JobRepository.listIdsByCompany).mockResolvedValue([21] as never);

    await expectApiError(ApplicationService.listManaged(9, { page: 1, pageSize: 10, jobId: 999 }), 404);
  });
});

describe('T14.3 — ApplicationService.getDetail (phân quyền)', () => {
  it('sinh viên chủ đơn xem được chi tiết kèm lịch sử', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication({ studentId: 7 }));
    vi.mocked(ApplicationStatusHistoryRepository.listByApplication).mockResolvedValue([] as never);

    const detail = await ApplicationService.getDetail(7, 'STUDENT', 100);

    expect(detail.id).toBe(100);
    expect(detail.history).toEqual([]);
  });

  it('sinh viên khác nhận 404', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication({ studentId: 8 }));
    await expectApiError(ApplicationService.getDetail(7, 'STUDENT', 100), 404);
  });

  it('nhà tuyển dụng ngoài doanh nghiệp nhận 404', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication());
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 999 } as never);

    await expectApiError(ApplicationService.getDetail(9, 'EMPLOYER', 100), 404);
  });

  it('vai trò không hỗ trợ nhận 403', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication());
    await expectApiError(ApplicationService.getDetail(1, 'ADMIN', 100), 403);
  });
});

describe('T14.3 — ApplicationService.updateStatus', () => {
  it('chuyển trạng thái thành công, luôn ghi lịch sử và thông báo sinh viên (BR12)', async () => {
    vi.mocked(ApplicationRepository.findDetailById)
      .mockResolvedValueOnce(makeApplication({ status: 'SUBMITTED' }))
      .mockResolvedValueOnce(makeApplication({ status: 'INTERVIEW' }));
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);

    const result = await ApplicationService.updateStatus(9, 100, { status: 'INTERVIEW', note: 'Hẹn vòng 1' });

    expect(result.status).toBe('INTERVIEW');
    expect(ApplicationStatusHistoryRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ oldStatus: 'SUBMITTED', newStatus: 'INTERVIEW', note: 'Hẹn vòng 1' }),
      expect.anything(),
    );
    expect(NotificationService.applicationStatusChangedToStudent).toHaveBeenCalled();
  });

  it('ném 404 khi đơn không thuộc doanh nghiệp (BR03)', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication());
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 999 } as never);

    await expectApiError(ApplicationService.updateStatus(9, 100, { status: 'INTERVIEW' }), 404);
  });

  it('ném 422 khi trạng thái không hợp lệ', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication());
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);

    await expectApiError(ApplicationService.updateStatus(9, 100, { status: 'SUBMITTED' }), 422);
  });

  it('ném 409 khi trùng trạng thái hoặc đơn đã kết thúc', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5 } as never);

    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication({ status: 'INTERVIEW' }));
    await expectApiError(ApplicationService.updateStatus(9, 100, { status: 'INTERVIEW' }), 409);

    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication({ status: 'REJECTED' }));
    await expectApiError(ApplicationService.updateStatus(9, 100, { status: 'INTERVIEW' }), 409);
  });
});

describe('T17.2 — Doanh nghiệp bị khóa: dừng nghiệp vụ ứng tuyển', () => {
  it('apply ném 409 khi doanh nghiệp của tin bị khóa', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob());
    vi.mocked(CompanyRepository.findById).mockResolvedValue({ id: 5, status: 'LOCKED' } as never);

    await expectApiError(ApplicationService.apply(7, { jobId: 21 }), 409);
    expect(ApplicationRepository.create).not.toHaveBeenCalled();
  });

  it('listManaged ném 403 khi doanh nghiệp bị khóa', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5, status: 'LOCKED' } as never);
    await expectApiError(ApplicationService.listManaged(9, { page: 1, pageSize: 10 }), 403);
  });

  it('getDetail (nhà tuyển dụng) ném 403 khi doanh nghiệp bị khóa', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication());
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5, status: 'LOCKED' } as never);

    await expectApiError(ApplicationService.getDetail(9, 'EMPLOYER', 100), 403);
  });

  it('updateStatus ném 403 khi doanh nghiệp bị khóa', async () => {
    vi.mocked(ApplicationRepository.findDetailById).mockResolvedValue(makeApplication());
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5, status: 'LOCKED' } as never);

    await expectApiError(ApplicationService.updateStatus(9, 100, { status: 'INTERVIEW' }), 403);
  });
});
