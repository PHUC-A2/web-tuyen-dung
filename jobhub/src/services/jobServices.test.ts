import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T08 (Quản lý tin tuyển dụng — Nhà tuyển dụng) và
 * T09 (Tìm kiếm, lọc việc làm & xem chi tiết — Client).
 * Mock toàn bộ Repository và transaction để kiểm thử logic nghiệp vụ mà không cần CSDL thật.
 */
vi.mock('@/lib/database', () => ({
  sequelize: {
    transaction: vi.fn(async (callback: (transaction: unknown) => unknown) => callback({ id: 'tx' })),
  },
}));

vi.mock('@/repositories', () => ({
  CompanyRepository: { findByOwnerUserId: vi.fn() },
  CatalogRepository: {
    findActiveIndustryById: vi.fn(),
    listActiveByIds: vi.fn(),
    listActiveMajorsByIds: vi.fn(),
  },
  JobRepository: {
    listManaged: vi.fn(),
    listPublic: vi.fn(),
    findOwnedById: vi.fn(),
    findBySlug: vi.fn(),
    findBySlugWithRelations: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    destroy: vi.fn(),
    countRelated: vi.fn(),
  },
  JobSkillRepository: { replaceForJob: vi.fn() },
  JobMajorRepository: { replaceForJob: vi.fn() },
  AuditLogRepository: { create: vi.fn() },
}));

vi.mock('./NotificationService', () => ({
  NotificationService: { jobSubmittedToAdmins: vi.fn() },
}));

import { ApiError } from '@/lib/http';
import {
  AuditLogRepository,
  CatalogRepository,
  CompanyRepository,
  JobMajorRepository,
  JobRepository,
  JobSkillRepository,
} from '@/repositories';
import { JobService } from './JobService';
import { NotificationService } from './NotificationService';
import type { RequestContext } from '@/types/auth';

/** Assert một promise ném ApiError với đúng status. */
async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

/** Ngày theo giờ địa phương (YYYY-MM-DD) lệch `offsetDays` so với hôm nay. */
function isoDate(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const CONTEXT: RequestContext = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

/** Bản ghi `companies` giả lập. */
function makeCompany(overrides: Record<string, unknown> = {}) {
  return {
    id: 3,
    ownerUserId: 1,
    name: 'Công ty ABC',
    slug: 'cong-ty-abc',
    verificationStatus: 'VERIFIED',
    ...overrides,
  } as never;
}

/** Bản ghi `jobs` kèm quan hệ giả lập (đủ trường cho `toJobDto` / `toJobListItemDto`). */
function makeJob(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    companyId: 3,
    createdBy: 1,
    title: 'Thực tập sinh Frontend',
    slug: 'thuc-tap-sinh-frontend',
    description: 'Mô tả công việc',
    requirements: null,
    benefits: null,
    industryId: 1,
    employmentType: 'INTERNSHIP',
    jobLevel: 'INTERN',
    workMode: 'HYBRID',
    salaryMin: '5000000',
    salaryMax: '8000000',
    salaryCurrency: 'VND',
    isSalaryNegotiable: false,
    quantity: 2,
    location: 'Hà Nội',
    province: 'Hà Nội',
    deadline: isoDate(30),
    status: 'DRAFT',
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    publishedAt: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
    industry: { id: 1, name: 'Công nghệ thông tin' },
    company: {
      id: 3,
      name: 'Công ty ABC',
      slug: 'cong-ty-abc',
      logoUrl: null,
      province: 'Hà Nội',
      verificationStatus: 'VERIFIED',
    },
    jobSkills: [
      { skillId: 10, requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE', skill: { id: 10, name: 'React' } },
    ],
    jobMajors: [{ majorId: 20, relevance: 'RELATED', major: { id: 20, name: 'Công nghệ thông tin' } }],
    ...overrides,
  } as never;
}

/** Dữ liệu tin hợp lệ dùng cho create/update. */
function validJobInput(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Thực tập sinh Frontend',
    slug: 'thuc-tap-sinh-frontend',
    description: 'Mô tả công việc',
    requirements: 'Yêu cầu ứng viên',
    benefits: 'Quyền lợi',
    industryId: 1,
    employmentType: 'INTERNSHIP',
    jobLevel: 'INTERN',
    workMode: 'HYBRID',
    salaryMin: 5000000,
    salaryMax: 8000000,
    quantity: 2,
    location: 'Hà Nội',
    province: 'Hà Nội',
    deadline: isoDate(30),
    skills: [{ skillId: 10, requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE' }],
    majors: [{ majorId: 20, relevance: 'REQUIRED' }],
    ...overrides,
  };
}

/** Thiết lập mock cho danh mục hợp lệ (industry/skill/major đều tồn tại). */
function mockCatalogsValid(): void {
  vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue({ id: 1 } as never);
  vi.mocked(CatalogRepository.listActiveByIds).mockResolvedValue([{ id: 10 }] as never);
  vi.mocked(CatalogRepository.listActiveMajorsByIds).mockResolvedValue([{ id: 20 }] as never);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('T08.3 — JobService.listManaged / getManaged', () => {
  it('listManaged ném 404 khi Employer chưa có hồ sơ doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null);
    await expectApiError(JobService.listManaged(1, { page: 1, pageSize: 12 }), 404);
    expect(JobRepository.listManaged).not.toHaveBeenCalled();
  });

  it('listManaged trả kết quả phân trang', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.listManaged).mockResolvedValue({ rows: [makeJob()], count: 1 } as never);

    const result = await JobService.listManaged(1, { page: 1, pageSize: 12 });

    expect(JobRepository.listManaged).toHaveBeenCalledWith(3, { page: 1, pageSize: 12 });
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
    expect(result.items[0].companyName).toBe('Công ty ABC');
    expect(result.items[0].skills).toEqual([{ id: 10, name: 'React' }]);
  });

  it('getManaged ném 404 khi tin không thuộc quyền sở hữu', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(null);
    await expectApiError(JobService.getManaged(1, 99), 404);
  });

  it('getManaged trả DTO đầy đủ kèm kỹ năng và ngành học', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob());

    const job = await JobService.getManaged(1, 1);

    expect(job.slug).toBe('thuc-tap-sinh-frontend');
    expect(job.industryName).toBe('Công nghệ thông tin');
    expect(job.skills[0]).toMatchObject({ skillId: 10, skillName: 'React', requirementType: 'REQUIRED' });
    expect(job.majors[0]).toMatchObject({ majorId: 20, majorName: 'Công nghệ thông tin', relevance: 'RELATED' });
    expect(job.company?.verificationStatus).toBe('VERIFIED');
  });
});

describe('T08.1 — JobService.create / update', () => {
  it('create ném 404 khi chưa có hồ sơ doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null);
    await expectApiError(JobService.create(1, validJobInput(), CONTEXT), 404);
  });

  it('create ném 422 khi thiếu trường bắt buộc', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    await expectApiError(JobService.create(1, { title: '' }, CONTEXT), 422);
    expect(JobRepository.create).not.toHaveBeenCalled();
  });

  it('create ném 422 khi lĩnh vực không tồn tại trong danh mục', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue(null);
    await expectApiError(JobService.create(1, validJobInput(), CONTEXT), 422);
    expect(JobRepository.create).not.toHaveBeenCalled();
  });

  it('create ném 409 khi slug đã được sử dụng', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    mockCatalogsValid();
    vi.mocked(JobRepository.findBySlug).mockResolvedValue({ id: 88 } as never);
    await expectApiError(JobService.create(1, validJobInput(), CONTEXT), 409);
    expect(JobRepository.create).not.toHaveBeenCalled();
  });

  it('create lưu tin trong transaction kèm kỹ năng, ngành học và ghi audit (BR13)', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    mockCatalogsValid();
    vi.mocked(JobRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(JobRepository.create).mockResolvedValue(makeJob());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob());
    vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);

    const job = await JobService.create(1, validJobInput(), CONTEXT);

    expect(JobRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: 3, createdBy: 1, title: 'Thực tập sinh Frontend' }),
      expect.anything(),
    );
    expect(JobSkillRepository.replaceForJob).toHaveBeenCalledWith(
      1,
      [{ skillId: 10, requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE' }],
      expect.anything(),
    );
    expect(JobMajorRepository.replaceForJob).toHaveBeenCalledWith(
      1,
      [{ majorId: 20, relevance: 'REQUIRED' }],
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'JOB_CREATED', entityType: 'job', entityId: 1 }),
    );
    expect(job.id).toBe(1);
  });

  it('update ném 409 khi tin không ở trạng thái bản nháp/bị từ chối', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ status: 'PUBLISHED' }));
    await expectApiError(JobService.update(1, 1, validJobInput(), CONTEXT), 409);
    expect(JobRepository.update).not.toHaveBeenCalled();
  });

  it('update cập nhật tin và thay thế danh sách kỹ năng/ngành', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ status: 'REJECTED' }));
    mockCatalogsValid();
    vi.mocked(JobRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);

    await JobService.update(1, 1, validJobInput({ title: 'Thực tập sinh Backend' }), CONTEXT);

    expect(JobRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ title: 'Thực tập sinh Backend' }),
      expect.anything(),
    );
    expect(JobSkillRepository.replaceForJob).toHaveBeenCalledTimes(1);
    expect(JobMajorRepository.replaceForJob).toHaveBeenCalledTimes(1);
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'JOB_UPDATED', entityId: 1 }),
    );
  });
});

describe('T08 — JobService.remove', () => {
  it('xóa mềm (chuyển CLOSED) khi tin đã phát sinh ứng tuyển/lời mời', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ status: 'PUBLISHED' }));
    vi.mocked(JobRepository.countRelated).mockResolvedValue(2);
    vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);

    const result = await JobService.remove(1, 1, CONTEXT);

    expect(JobRepository.updateStatus).toHaveBeenCalledWith(1, { status: 'CLOSED' });
    expect(JobRepository.destroy).not.toHaveBeenCalled();
    expect(result).toEqual({ deleted: true, softDeleted: true });
  });

  it('xóa vật lý khi tin chưa phát sinh dữ liệu liên quan', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob());
    vi.mocked(JobRepository.countRelated).mockResolvedValue(0);
    vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);

    const result = await JobService.remove(1, 1, CONTEXT);

    expect(JobRepository.destroy).toHaveBeenCalledWith(1, expect.anything());
    expect(result).toEqual({ deleted: true, softDeleted: false });
  });
});

describe('T08.2 — JobService.submit / close', () => {
  it('submit ném 409 khi tin không ở trạng thái bản nháp/bị từ chối', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ status: 'PUBLISHED' }));
    await expectApiError(JobService.submit(1, 1, CONTEXT), 409);
  });

  it('submit ném 422 khi hạn ứng tuyển đã qua', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ deadline: isoDate(-1) }));
    await expectApiError(JobService.submit(1, 1, CONTEXT), 422);
    expect(JobRepository.updateStatus).not.toHaveBeenCalled();
  });

  it('submit chuyển DRAFT → PENDING_APPROVAL và ghi audit', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById)
      .mockResolvedValueOnce(makeJob({ status: 'DRAFT' }))
      .mockResolvedValue(makeJob({ status: 'PENDING_APPROVAL' }));
    vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);

    const job = await JobService.submit(1, 1, CONTEXT);

    expect(JobRepository.updateStatus).toHaveBeenCalledWith(
      1,
      {
        status: 'PENDING_APPROVAL',
        rejectionReason: null,
      },
      expect.anything(),
    );
    expect(NotificationService.jobSubmittedToAdmins).toHaveBeenCalledWith(
      'Thực tập sinh Frontend',
      1,
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'JOB_SUBMITTED', entityId: 1 }),
    );
    expect(job.status).toBe('PENDING_APPROVAL');
  });

  it('close ném 409 khi tin không ở trạng thái hiển thị', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById).mockResolvedValue(makeJob({ status: 'DRAFT' }));
    await expectApiError(JobService.close(1, 1, CONTEXT), 409);
  });

  it('close chuyển PUBLISHED → CLOSED', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany());
    vi.mocked(JobRepository.findOwnedById)
      .mockResolvedValueOnce(makeJob({ status: 'PUBLISHED' }))
      .mockResolvedValue(makeJob({ status: 'CLOSED' }));
    vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);

    const job = await JobService.close(1, 1, CONTEXT);

    expect(JobRepository.updateStatus).toHaveBeenCalledWith(1, { status: 'CLOSED' });
    expect(job.status).toBe('CLOSED');
  });
});

describe('T09.1 — JobService.listPublic', () => {
  it('trả danh sách tin công khai kèm phân trang', async () => {
    vi.mocked(JobRepository.listPublic).mockResolvedValue({
      rows: [makeJob({ status: 'PUBLISHED', publishedAt: new Date('2026-01-05T00:00:00Z') })],
      count: 1,
    } as never);

    const result = await JobService.listPublic({ page: 1, pageSize: 12 });

    expect(JobRepository.listPublic).toHaveBeenCalledWith({ page: 1, pageSize: 12 });
    expect(result.total).toBe(1);
    expect(result.items[0].slug).toBe('thuc-tap-sinh-frontend');
    expect(result.items[0].isExpired).toBe(false);
  });

  it('trả danh sách rỗng khi không có tin phù hợp', async () => {
    vi.mocked(JobRepository.listPublic).mockResolvedValue({ rows: [], count: 0 } as never);

    const result = await JobService.listPublic({ page: 2, pageSize: 6 });

    expect(result.items).toEqual([]);
    expect(result.totalPages).toBe(1);
  });
});

describe('T09.2 — JobService.getPublicBySlug', () => {
  it('ném 404 khi slug không tồn tại', async () => {
    vi.mocked(JobRepository.findBySlugWithRelations).mockResolvedValue(null);
    await expectApiError(JobService.getPublicBySlug('khong-ton-tai'), 404);
  });

  it('ném 404 khi tin chưa công khai (BR04)', async () => {
    vi.mocked(JobRepository.findBySlugWithRelations).mockResolvedValue(makeJob({ status: 'CLOSED' }));
    await expectApiError(JobService.getPublicBySlug('thuc-tap-sinh-frontend'), 404);
  });

  it('trả DTO đầy đủ khi tin đã PUBLISHED', async () => {
    vi.mocked(JobRepository.findBySlugWithRelations).mockResolvedValue(
      makeJob({ status: 'PUBLISHED', publishedAt: new Date('2026-01-05T00:00:00Z') }),
    );

    const job = await JobService.getPublicBySlug('thuc-tap-sinh-frontend');

    expect(job.slug).toBe('thuc-tap-sinh-frontend');
    expect(job.company?.name).toBe('Công ty ABC');
    expect(job.description).toBe('Mô tả công việc');
    expect(job.majors).toHaveLength(1);
  });
});

describe('T17.2 — Doanh nghiệp bị khóa: dừng thao tác quản lý tin', () => {
  it('listManaged ném 403 khi doanh nghiệp bị khóa', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany({ status: 'LOCKED' }));
    await expectApiError(JobService.listManaged(1, { page: 1, pageSize: 12 }), 403);
    expect(JobRepository.listManaged).not.toHaveBeenCalled();
  });

  it('create ném 403 khi doanh nghiệp bị khóa', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany({ status: 'LOCKED' }));
    await expectApiError(JobService.create(1, validJobInput(), CONTEXT), 403);
    expect(JobRepository.create).not.toHaveBeenCalled();
  });

  it('getPublicBySlug ném 404 khi doanh nghiệp bị khóa (ẩn khỏi trang công khai)', async () => {
    vi.mocked(JobRepository.findBySlugWithRelations).mockResolvedValue(
      makeJob({
        status: 'PUBLISHED',
        publishedAt: new Date('2026-01-05T00:00:00Z'),
        company: {
          id: 3,
          name: 'Công ty ABC',
          slug: 'cong-ty-abc',
          logoUrl: null,
          province: 'Hà Nội',
          verificationStatus: 'VERIFIED',
          status: 'LOCKED',
        },
      }),
    );
    await expectApiError(JobService.getPublicBySlug('thuc-tap-sinh-frontend'), 404);
  });
});
