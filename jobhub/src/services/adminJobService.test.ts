import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T18.1 (Kiểm duyệt tin tuyển dụng — UC22).
 * Mock Repository + transaction để kiểm thử luồng trạng thái duyệt/từ chối, bắt buộc lý do khi
 * từ chối, thông báo kết quả cho nhà tuyển dụng và ghi audit_logs (BR13).
 */
vi.mock('@/lib/database', () => ({
  sequelize: { transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback({})) },
}));

vi.mock('@/repositories', () => ({
  AuditLogRepository: { create: vi.fn() },
  CompanyRepository: { findById: vi.fn() },
  JobRepository: {
    listForAdmin: vi.fn(),
    findById: vi.fn(),
    findDetailForAdmin: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

vi.mock('./NotificationService', () => ({
  NotificationService: { jobModerationResultToEmployer: vi.fn() },
}));

vi.mock('./jobMappers', () => ({
  toJobSkills: vi.fn(() => []),
  toJobMajors: vi.fn(() => []),
}));

import { ApiError } from '@/lib/http';
import { AuditLogRepository, CompanyRepository, JobRepository } from '@/repositories';
import { AdminJobService } from './AdminJobService';
import { NotificationService } from './NotificationService';

const CONTEXT = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

function makeJob(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    title: 'Lập trình viên React',
    slug: 'lap-trinh-vien-react',
    companyId: 3,
    description: 'Mô tả công việc',
    requirements: null,
    benefits: null,
    quantity: 2,
    location: 'Quận 1',
    province: 'TP. Hồ Chí Minh',
    employmentType: 'FULL_TIME',
    jobLevel: 'JUNIOR',
    workMode: 'ONSITE',
    salaryMin: '10000000.00',
    salaryMax: '15000000.00',
    salaryCurrency: 'VND',
    isSalaryNegotiable: false,
    deadline: '2026-12-31',
    status: 'PENDING_APPROVAL',
    reviewedBy: null,
    reviewedAt: null,
    rejectionReason: null,
    createdAt: new Date('2026-01-10T00:00:00Z'),
    updatedAt: new Date('2026-01-11T00:00:00Z'),
    company: { id: 3, name: 'Acme', slug: 'acme', verificationStatus: 'VERIFIED' },
    industry: { id: 2, name: 'IT' },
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
  vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);
  vi.mocked(JobRepository.updateStatus).mockResolvedValue(undefined as never);
});

describe('T18.1 — AdminJobService.list', () => {
  it('trả danh sách tin kèm phân trang và tên doanh nghiệp', async () => {
    vi.mocked(JobRepository.listForAdmin).mockResolvedValue({ rows: [makeJob()], count: 1 } as never);

    const result = await AdminJobService.list({ page: 1, pageSize: 12 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].companyName).toBe('Acme');
    expect(result.items[0].industryName).toBe('IT');
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});

describe('T18.1 — AdminJobService.getDetail', () => {
  it('ném 404 khi không tìm thấy tin tuyển dụng', async () => {
    vi.mocked(JobRepository.findDetailForAdmin).mockResolvedValue(null as never);
    await expectApiError(AdminJobService.getDetail(1), 404);
  });
});

describe('T18.1 — AdminJobService.moderate', () => {
  it('ném 422 khi quyết định không hợp lệ', async () => {
    await expectApiError(AdminJobService.moderate(1, 1, { decision: 'MAYBE' }, CONTEXT), 422);
  });

  it('ném 422 khi từ chối mà thiếu lý do', async () => {
    await expectApiError(AdminJobService.moderate(1, 1, { decision: 'REJECTED' }, CONTEXT), 422);
  });

  it('ném 404 khi tin tuyển dụng không tồn tại', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminJobService.moderate(1, 1, { decision: 'PUBLISHED' }, CONTEXT), 404);
  });

  it('ném 409 khi tin không ở trạng thái chờ duyệt', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob({ status: 'PUBLISHED' }));
    await expectApiError(AdminJobService.moderate(1, 1, { decision: 'PUBLISHED' }, CONTEXT), 409);
  });

  it('duyệt thành công: PUBLISHED + publishedAt, thông báo nhà tuyển dụng, ghi audit_logs', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob({ status: 'PENDING_APPROVAL' }));
    vi.mocked(CompanyRepository.findById).mockResolvedValue({ id: 3, ownerUserId: 9 } as never);
    vi.mocked(JobRepository.findDetailForAdmin).mockResolvedValue(
      makeJob({ status: 'PUBLISHED', reviewedBy: 1, reviewedAt: new Date('2026-02-01T00:00:00Z') }),
    );

    const result = await AdminJobService.moderate(1, 1, { decision: 'PUBLISHED' }, CONTEXT);

    expect(JobRepository.updateStatus).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        status: 'PUBLISHED',
        reviewedBy: 1,
        publishedAt: expect.any(Date),
        rejectionReason: null,
      }),
      expect.anything(),
    );
    expect(NotificationService.jobModerationResultToEmployer).toHaveBeenCalledWith(
      9,
      'Lập trình viên React',
      1,
      true,
      null,
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'JOB_APPROVED', entityType: 'job', entityId: 1 }),
    );
    expect(result.status).toBe('PUBLISHED');
  });

  it('từ chối thành công: REJECTED + lý do, thông báo kết quả, ghi audit_logs', async () => {
    vi.mocked(JobRepository.findById).mockResolvedValue(makeJob({ status: 'PENDING_APPROVAL' }));
    vi.mocked(CompanyRepository.findById).mockResolvedValue({ id: 3, ownerUserId: 9 } as never);
    vi.mocked(JobRepository.findDetailForAdmin).mockResolvedValue(
      makeJob({ status: 'REJECTED', rejectionReason: 'Thiếu thông tin lương' }),
    );

    await AdminJobService.moderate(1, 1, { decision: 'REJECTED', rejectionReason: 'Thiếu thông tin lương' }, CONTEXT);

    expect(JobRepository.updateStatus).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ status: 'REJECTED', rejectionReason: 'Thiếu thông tin lương' }),
      expect.anything(),
    );
    expect(NotificationService.jobModerationResultToEmployer).toHaveBeenCalledWith(
      9,
      'Lập trình viên React',
      1,
      false,
      'Thiếu thông tin lương',
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'JOB_REJECTED', entityId: 1 }),
    );
  });
});
