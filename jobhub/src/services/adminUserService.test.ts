import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T17.1 (Quản lý tài khoản người dùng — UC20).
 * Mock Repository để kiểm thử danh sách/chi tiết/cập nhật/khóa/mở khóa, chặn khóa quản trị
 * viên cuối cùng, thu hồi phiên khi khóa và ghi audit_logs (BR13/BR14).
 */
vi.mock('@/repositories', () => ({
  AuditLogRepository: { create: vi.fn() },
  AuthSessionRepository: { revokeAllByUserId: vi.fn() },
  CompanyRepository: { findByOwnerUserId: vi.fn() },
  UserRepository: {
    list: vi.fn(),
    findById: vi.fn(),
    updateAdminInfo: vi.fn(),
    updateStatus: vi.fn(),
    countByRole: vi.fn(),
  },
}));

import { ApiError } from '@/lib/http';
import { AuditLogRepository, AuthSessionRepository, CompanyRepository, UserRepository } from '@/repositories';
import { AdminUserService } from './AdminUserService';

const CONTEXT = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    email: 'sv@jobhub.vn',
    fullName: 'Nguyễn Văn A',
    phone: null,
    avatarUrl: null,
    role: 'STUDENT',
    status: 'ACTIVE',
    emailVerifiedAt: new Date('2026-01-01T00:00:00Z'),
    lastLoginAt: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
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

describe('T17.1 — AdminUserService.list', () => {
  it('trả danh sách người dùng kèm phân trang', async () => {
    vi.mocked(UserRepository.list).mockResolvedValue({ rows: [makeUser()], count: 1 } as never);

    const result = await AdminUserService.list({ page: 1, pageSize: 12 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].email).toBe('sv@jobhub.vn');
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});

describe('T17.1 — AdminUserService.getDetail', () => {
  it('ném 404 khi không tìm thấy tài khoản', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminUserService.getDetail(7), 404);
  });

  it('kèm hồ sơ doanh nghiệp khi tài khoản là Employer', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ role: 'EMPLOYER' }));
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({
      id: 5,
      name: 'Acme',
      slug: 'acme',
      verificationStatus: 'PENDING',
    } as never);

    const result = await AdminUserService.getDetail(7);

    expect(result.company?.id).toBe(5);
    expect(result.company?.verificationStatus).toBe('PENDING');
  });

  it('không truy vấn doanh nghiệp khi tài khoản là Student', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser());
    const result = await AdminUserService.getDetail(7);
    expect(result.company).toBeNull();
    expect(CompanyRepository.findByOwnerUserId).not.toHaveBeenCalled();
  });
});

describe('T17.1 — AdminUserService.update', () => {
  it('ném 422 khi họ tên trống', async () => {
    await expectApiError(AdminUserService.update(1, 7, { fullName: '  ' }, CONTEXT), 422);
  });

  it('ném 422 khi số điện thoại sai định dạng', async () => {
    await expectApiError(AdminUserService.update(1, 7, { fullName: 'A', phone: 'abc' }, CONTEXT), 422);
  });

  it('ném 404 khi tài khoản không tồn tại', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminUserService.update(1, 7, { fullName: 'A' }, CONTEXT), 404);
  });

  it('cập nhật thành công và ghi audit_logs', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ fullName: 'Trần Thị B' }));

    const result = await AdminUserService.update(1, 7, { fullName: 'Trần Thị B', phone: '0912345678' }, CONTEXT);

    expect(UserRepository.updateAdminInfo).toHaveBeenCalledWith(7, {
      fullName: 'Trần Thị B',
      phone: '0912345678',
    });
    expect(result.fullName).toBe('Trần Thị B');
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_USER_UPDATED', entityId: 7 }),
    );
  });
});

describe('T17.1 — AdminUserService.lock', () => {
  it('ném 404 khi tài khoản không tồn tại', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminUserService.lock(1, 7, CONTEXT), 404);
  });

  it('ném 409 khi tài khoản đã bị khóa trước đó', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ status: 'LOCKED' }));
    await expectApiError(AdminUserService.lock(1, 7, CONTEXT), 409);
  });

  it('ném 409 khi khóa quản trị viên cuối cùng của hệ thống', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ role: 'ADMIN', id: 1 }));
    vi.mocked(UserRepository.countByRole).mockResolvedValue(1);

    await expectApiError(AdminUserService.lock(1, 1, CONTEXT), 409);
    expect(UserRepository.updateStatus).not.toHaveBeenCalled();
  });

  it('khóa thành công: đặt LOCKED, thu hồi toàn bộ phiên và ghi audit_logs', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ status: 'ACTIVE' }));

    await AdminUserService.lock(1, 7, CONTEXT);

    expect(UserRepository.updateStatus).toHaveBeenCalledWith(7, 'LOCKED');
    expect(AuthSessionRepository.revokeAllByUserId).toHaveBeenCalledWith(7, expect.any(Date));
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_USER_LOCKED', entityId: 7 }),
    );
  });

  it('cho phép khóa quản trị viên khi còn nhiều hơn một admin hoạt động', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ role: 'ADMIN', id: 2 }));
    vi.mocked(UserRepository.countByRole).mockResolvedValue(3);

    await AdminUserService.lock(1, 2, CONTEXT);

    expect(UserRepository.updateStatus).toHaveBeenCalledWith(2, 'LOCKED');
  });
});

describe('T17.1 — AdminUserService.unlock', () => {
  it('ném 404 khi tài khoản không tồn tại', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminUserService.unlock(1, 7, CONTEXT), 404);
  });

  it('ném 409 khi tài khoản không ở trạng thái bị khóa', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ status: 'ACTIVE' }));
    await expectApiError(AdminUserService.unlock(1, 7, CONTEXT), 409);
  });

  it('mở khóa thành công: đặt ACTIVE và ghi audit_logs', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(makeUser({ status: 'LOCKED' }));

    await AdminUserService.unlock(1, 7, CONTEXT);

    expect(UserRepository.updateStatus).toHaveBeenCalledWith(7, 'ACTIVE');
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_USER_UNLOCKED', entityId: 7 }),
    );
  });
});
