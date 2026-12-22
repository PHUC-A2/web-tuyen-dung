import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T20.2 (Nhật ký hoạt động — UC26, BR13).
 * Mock Repository để kiểm thử danh sách nhật ký kèm người thực hiện, bộ lọc động và phân trang.
 */
vi.mock('@/repositories', () => ({
  AuditLogRepository: {
    list: vi.fn(),
    listActions: vi.fn(),
    listEntityTypes: vi.fn(),
    listActors: vi.fn(),
  },
}));

import { AuditLogRepository } from '@/repositories';
import { AdminAuditLogService } from './AdminAuditLogService';

function makeLog(overrides: Record<string, unknown> = {}) {
  return {
    id: 42,
    userId: 1,
    action: 'JOB_PUBLISHED',
    entityType: 'job',
    entityId: 3,
    ipAddress: '127.0.0.1',
    oldValues: { status: 'PENDING_APPROVAL' },
    newValues: { status: 'PUBLISHED' },
    createdAt: new Date('2026-02-01T08:30:00Z'),
    user: { id: 1, fullName: 'Quản trị viên', email: 'admin@jobhub.vn' },
    ...overrides,
  } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(AuditLogRepository.listActions).mockResolvedValue([]);
  vi.mocked(AuditLogRepository.listEntityTypes).mockResolvedValue([]);
  vi.mocked(AuditLogRepository.listActors).mockResolvedValue([]);
});

describe('T20.2 — AdminAuditLogService.list', () => {
  it('trả danh sách nhật ký kèm người thực hiện và giá trị cũ/mới', async () => {
    vi.mocked(AuditLogRepository.list).mockResolvedValue({ rows: [makeLog()], count: 1 } as never);
    vi.mocked(AuditLogRepository.listActions).mockResolvedValue(['JOB_PUBLISHED']);
    vi.mocked(AuditLogRepository.listEntityTypes).mockResolvedValue(['job']);
    vi.mocked(AuditLogRepository.listActors).mockResolvedValue([
      { id: 1, fullName: 'Quản trị viên', email: 'admin@jobhub.vn' },
    ]);

    const result = await AdminAuditLogService.list({ page: 1, pageSize: 20 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      id: 42,
      userName: 'Quản trị viên',
      userEmail: 'admin@jobhub.vn',
      action: 'JOB_PUBLISHED',
      entityType: 'job',
      entityId: 3,
      oldValues: { status: 'PENDING_APPROVAL' },
      newValues: { status: 'PUBLISHED' },
    });
    expect(result.items[0].createdAt).toBe('2026-02-01T08:30:00.000Z');
    expect(result.filters).toEqual({
      actions: ['JOB_PUBLISHED'],
      entityTypes: ['job'],
      actors: [{ id: 1, fullName: 'Quản trị viên', email: 'admin@jobhub.vn' }],
    });
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });

  it('gán null cho người thực hiện khi nhật ký do hệ thống ghi', async () => {
    vi.mocked(AuditLogRepository.list).mockResolvedValue({
      rows: [makeLog({ userId: null, user: null })],
      count: 1,
    } as never);

    const result = await AdminAuditLogService.list({ page: 1, pageSize: 20 });

    expect(result.items[0].userName).toBeNull();
    expect(result.items[0].userEmail).toBeNull();
  });

  it('tính totalPages theo số bản ghi và kích thước trang', async () => {
    vi.mocked(AuditLogRepository.list).mockResolvedValue({ rows: [], count: 45 } as never);

    const result = await AdminAuditLogService.list({ page: 2, pageSize: 20 });

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(45);
    expect(result.totalPages).toBe(3);
  });
});
