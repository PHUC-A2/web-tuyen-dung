import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T18.2 (Quản lý danh mục dùng chung — UC23).
 * Mock Repository để kiểm thử chống trùng tên/mã, ngừng dùng thay vì xóa khi đang được tham chiếu
 * (BR14) và ghi audit_logs (BR13).
 */
vi.mock('@/repositories', () => ({
  AuditLogRepository: { create: vi.fn() },
  CatalogRepository: {
    listAll: vi.fn(),
    countReferences: vi.fn(),
    findById: vi.fn(),
    findByName: vi.fn(),
    findByCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  },
}));

import { ApiError } from '@/lib/http';
import { AuditLogRepository, CatalogRepository } from '@/repositories';
import { AdminCategoryService } from './AdminCategoryService';

const CONTEXT = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 10,
    name: 'CNTT',
    code: 'CNTT',
    category: null,
    description: null,
    address: null,
    province: null,
    isActive: true,
    createdAt: new Date('2026-01-10T00:00:00Z'),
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
  vi.mocked(CatalogRepository.findByName).mockResolvedValue(null as never);
  vi.mocked(CatalogRepository.findByCode).mockResolvedValue(null as never);
  vi.mocked(CatalogRepository.update).mockResolvedValue(undefined as never);
  vi.mocked(CatalogRepository.destroy).mockResolvedValue(undefined as never);
});

describe('T18.2 — AdminCategoryService.list', () => {
  it('trả danh mục kèm số tham chiếu và phân trang', async () => {
    vi.mocked(CatalogRepository.listAll).mockResolvedValue({ rows: [makeRow()], count: 1 } as never);
    vi.mocked(CatalogRepository.countReferences).mockResolvedValue(3);

    const result = await AdminCategoryService.list('majors', { page: 1, pageSize: 12 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].referenceCount).toBe(3);
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});

describe('T18.2 — AdminCategoryService.create', () => {
  it('ném 422 khi thiếu tên danh mục', async () => {
    await expectApiError(AdminCategoryService.create('majors', { name: '' }, 1, CONTEXT), 422);
  });

  it('ném 409 khi tên danh mục đã tồn tại', async () => {
    vi.mocked(CatalogRepository.findByName).mockResolvedValue(makeRow());
    await expectApiError(AdminCategoryService.create('majors', { name: 'CNTT' }, 1, CONTEXT), 409);
  });

  it('ném 409 khi mã danh mục đã tồn tại', async () => {
    vi.mocked(CatalogRepository.findByCode).mockResolvedValue(makeRow());
    await expectApiError(AdminCategoryService.create('majors', { name: 'KTPM', code: 'CNTT' }, 1, CONTEXT), 409);
  });

  it('tạo thành công: trả DTO với referenceCount 0 và ghi audit_logs', async () => {
    vi.mocked(CatalogRepository.create).mockResolvedValue(makeRow({ id: 21, name: 'KTPM' }));

    const result = await AdminCategoryService.create('majors', { name: 'KTPM' }, 1, CONTEXT);

    expect(CatalogRepository.create).toHaveBeenCalledWith(
      'majors',
      expect.objectContaining({ name: 'KTPM' }),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CATALOG_CREATED', entityType: 'major', entityId: 21 }),
    );
    expect(result.referenceCount).toBe(0);
    expect(result.name).toBe('KTPM');
  });
});

describe('T18.2 — AdminCategoryService.update', () => {
  it('ném 404 khi mục danh mục không tồn tại', async () => {
    vi.mocked(CatalogRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminCategoryService.update('majors', 99, { name: 'X' }, 1, CONTEXT), 404);
  });

  it('ném 409 khi tên trùng với mục khác', async () => {
    vi.mocked(CatalogRepository.findById).mockResolvedValue(makeRow({ id: 10 }));
    vi.mocked(CatalogRepository.findByName).mockResolvedValue(makeRow({ id: 11 }));
    await expectApiError(AdminCategoryService.update('majors', 10, { name: 'CNTT' }, 1, CONTEXT), 409);
  });

  it('cập nhật thành công và ghi audit_logs', async () => {
    vi.mocked(CatalogRepository.findById).mockResolvedValue(makeRow({ id: 10 }));
    vi.mocked(CatalogRepository.countReferences).mockResolvedValue(0);

    await AdminCategoryService.update('majors', 10, { name: 'Khoa học máy tính' }, 1, CONTEXT);

    expect(CatalogRepository.update).toHaveBeenCalledWith(
      'majors',
      10,
      expect.objectContaining({ name: 'Khoa học máy tính' }),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CATALOG_UPDATED', entityId: 10 }),
    );
  });
});

describe('T18.2 — AdminCategoryService.remove', () => {
  it('ném 404 khi mục danh mục không tồn tại', async () => {
    vi.mocked(CatalogRepository.findById).mockResolvedValue(null as never);
    await expectApiError(AdminCategoryService.remove('majors', 99, 1, CONTEXT), 404);
  });

  it('ngừng dùng (is_active = FALSE) khi mục đang được tham chiếu (BR14)', async () => {
    vi.mocked(CatalogRepository.findById).mockResolvedValue(makeRow({ id: 10 }));
    vi.mocked(CatalogRepository.countReferences).mockResolvedValue(4);

    const result = await AdminCategoryService.remove('majors', 10, 1, CONTEXT);

    expect(CatalogRepository.update).toHaveBeenCalledWith(
      'majors',
      10,
      expect.objectContaining({ isActive: false }),
    );
    expect(CatalogRepository.destroy).not.toHaveBeenCalled();
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CATALOG_DEACTIVATED', entityId: 10 }),
    );
    expect(result).toEqual({ deleted: false, deactivated: true });
  });

  it('xóa cứng khi mục chưa được tham chiếu', async () => {
    vi.mocked(CatalogRepository.findById).mockResolvedValue(makeRow({ id: 10 }));
    vi.mocked(CatalogRepository.countReferences).mockResolvedValue(0);

    const result = await AdminCategoryService.remove('majors', 10, 1, CONTEXT);

    expect(CatalogRepository.destroy).toHaveBeenCalledWith('majors', 10);
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CATALOG_DELETED', entityId: 10 }),
    );
    expect(result).toEqual({ deleted: true, deactivated: false });
  });
});
