import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T17.2 (Xác minh doanh nghiệp — UC21).
 * Mock Repository + transaction để kiểm thử luồng trạng thái duyệt/từ chối, bắt buộc lý do khi
 * từ chối, thông báo cho nhà tuyển dụng và ghi audit_logs (BR13).
 */
vi.mock('@/lib/database', () => ({
  sequelize: { transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback({})) },
}));

vi.mock('@/repositories', () => ({
  AuditLogRepository: { create: vi.fn() },
  CompanyRepository: {
    list: vi.fn(),
    findById: vi.fn(),
    findDetailById: vi.fn(),
    updateVerification: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

vi.mock('./NotificationService', () => ({
  NotificationService: { companyVerificationResultToEmployer: vi.fn() },
}));

import { ApiError } from '@/lib/http';
import { AuditLogRepository, CompanyRepository } from '@/repositories';
import { AdminCompanyService } from './AdminCompanyService';
import { NotificationService } from './NotificationService';

const CONTEXT = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

function makeCompany(overrides: Record<string, unknown> = {}) {
  return {
    id: 5,
    ownerUserId: 9,
    name: 'Acme',
    slug: 'acme',
    taxCode: '0123456789',
    email: 'hr@acme.vn',
    phone: '0912345678',
    province: 'Hà Nội',
    address: '1 Đường A',
    website: 'https://acme.vn',
    description: 'Công ty công nghệ',
    logoUrl: null,
    verificationStatus: 'PENDING',
    status: 'ACTIVE',
    verifiedBy: null,
    verifiedAt: null,
    rejectionReason: null,
    createdAt: new Date('2026-01-10T00:00:00Z'),
    industry: { id: 3, name: 'IT' },
    owner: { id: 9, fullName: 'Lê Văn C', email: 'employer@acme.vn' },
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

describe('T17.2 — AdminCompanyService.list', () => {
  it('trả danh sách doanh nghiệp kèm phân trang', async () => {
    vi.mocked(CompanyRepository.list).mockResolvedValue({ rows: [makeCompany()], count: 1 } as never);

    const result = await AdminCompanyService.list({ page: 1, pageSize: 12 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].ownerName).toBe('Lê Văn C');
    expect(result.items[0].industryName).toBe('IT');
    expect(result.total).toBe(1);
  });
});

describe('T17.2 — AdminCompanyService.getDetail', () => {
  it('ném 404 khi không tìm thấy hồ sơ doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findDetailById).mockResolvedValue(null as never);
    await expectApiError(AdminCompanyService.getDetail(5), 404);
  });
});

describe('T17.2 — AdminCompanyService.verify', () => {
  it('ném 422 khi quyết định không hợp lệ', async () => {
    await expectApiError(AdminCompanyService.verify(1, 5, { decision: 'MAYBE' }, CONTEXT), 422);
  });

  it('ném 422 khi từ chối mà thiếu lý do', async () => {
    await expectApiError(AdminCompanyService.verify(1, 5, { decision: 'REJECTED' }, CONTEXT), 422);
  });

  it('ném 404 khi hồ sơ doanh nghiệp không tồn tại', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminCompanyService.verify(1, 5, { decision: 'VERIFIED' }, CONTEXT), 404);
  });

  it('ném 409 khi hồ sơ đã được xác minh', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ verificationStatus: 'VERIFIED' }));
    await expectApiError(AdminCompanyService.verify(1, 5, { decision: 'VERIFIED' }, CONTEXT), 409);
  });

  it('ném 409 khi hồ sơ đã ở trạng thái từ chối và tiếp tục từ chối', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ verificationStatus: 'REJECTED' }));
    await expectApiError(
      AdminCompanyService.verify(1, 5, { decision: 'REJECTED', rejectionReason: 'Thiếu MST' }, CONTEXT),
      409,
    );
  });

  it('duyệt thành công: cập nhật VERIFIED, thông báo nhà tuyển dụng và ghi audit_logs', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ verificationStatus: 'PENDING' }));
    vi.mocked(CompanyRepository.findDetailById).mockResolvedValue(
      makeCompany({ verificationStatus: 'VERIFIED', verifiedBy: 1 }),
    );

    const result = await AdminCompanyService.verify(1, 5, { decision: 'VERIFIED' }, CONTEXT);

    expect(CompanyRepository.updateVerification).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ verificationStatus: 'VERIFIED', verifiedBy: 1, rejectionReason: null }),
      expect.anything(),
    );
    expect(NotificationService.companyVerificationResultToEmployer).toHaveBeenCalledWith(
      9,
      'Acme',
      true,
      null,
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'COMPANY_VERIFIED', entityId: 5 }),
    );
    expect(result.verificationStatus).toBe('VERIFIED');
  });

  it('từ chối thành công: lưu lý do, thông báo kết quả và ghi audit_logs', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ verificationStatus: 'PENDING' }));
    vi.mocked(CompanyRepository.findDetailById).mockResolvedValue(
      makeCompany({ verificationStatus: 'REJECTED', rejectionReason: 'Thiếu MST' }),
    );

    await AdminCompanyService.verify(
      1,
      5,
      { decision: 'REJECTED', rejectionReason: 'Thiếu MST' },
      CONTEXT,
    );

    expect(CompanyRepository.updateVerification).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ verificationStatus: 'REJECTED', rejectionReason: 'Thiếu MST' }),
      expect.anything(),
    );
    expect(NotificationService.companyVerificationResultToEmployer).toHaveBeenCalledWith(
      9,
      'Acme',
      false,
      'Thiếu MST',
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'COMPANY_REJECTED', entityId: 5 }),
    );
  });

  it('cho phép duyệt lại hồ sơ đã bị từ chối', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ verificationStatus: 'REJECTED' }));
    vi.mocked(CompanyRepository.findDetailById).mockResolvedValue(
      makeCompany({ verificationStatus: 'VERIFIED' }),
    );

    const result = await AdminCompanyService.verify(1, 5, { decision: 'VERIFIED' }, CONTEXT);

    expect(CompanyRepository.updateVerification).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ verificationStatus: 'VERIFIED' }),
      expect.anything(),
    );
    expect(result.verificationStatus).toBe('VERIFIED');
  });
});

describe('T17.2 — AdminCompanyService.lock', () => {
  it('ném 404 khi hồ sơ doanh nghiệp không tồn tại', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminCompanyService.lock(1, 5, CONTEXT), 404);
  });

  it('ném 409 khi doanh nghiệp đã bị khóa', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ status: 'LOCKED' }));
    await expectApiError(AdminCompanyService.lock(1, 5, CONTEXT), 409);
  });

  it('khóa thành công: cập nhật LOCKED và ghi audit_logs', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ status: 'ACTIVE' }));
    vi.mocked(CompanyRepository.findDetailById).mockResolvedValue(makeCompany({ status: 'LOCKED' }));

    const result = await AdminCompanyService.lock(1, 5, CONTEXT);

    expect(CompanyRepository.updateStatus).toHaveBeenCalledWith(5, 'LOCKED');
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'COMPANY_LOCKED',
        entityId: 5,
        newValues: { status: 'LOCKED' },
      }),
    );
    expect(result.status).toBe('LOCKED');
  });
});

describe('T17.2 — AdminCompanyService.unlock', () => {
  it('ném 404 khi hồ sơ doanh nghiệp không tồn tại', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminCompanyService.unlock(1, 5, CONTEXT), 404);
  });

  it('ném 409 khi doanh nghiệp không ở trạng thái khóa', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ status: 'ACTIVE' }));
    await expectApiError(AdminCompanyService.unlock(1, 5, CONTEXT), 409);
  });

  it('mở khóa thành công: cập nhật ACTIVE và ghi audit_logs', async () => {
    vi.mocked(CompanyRepository.findById).mockResolvedValue(makeCompany({ status: 'LOCKED' }));
    vi.mocked(CompanyRepository.findDetailById).mockResolvedValue(makeCompany({ status: 'ACTIVE' }));

    const result = await AdminCompanyService.unlock(1, 5, CONTEXT);

    expect(CompanyRepository.updateStatus).toHaveBeenCalledWith(5, 'ACTIVE');
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'COMPANY_UNLOCKED',
        entityId: 5,
        newValues: { status: 'ACTIVE' },
      }),
    );
    expect(result.status).toBe('ACTIVE');
  });
});
