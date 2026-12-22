import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T19.2 (Quản lý báo cáo vi phạm — UC25).
 * Mock Repository để kiểm thử danh sách kèm nhãn đối tượng, chi tiết, xử lý RESOLVED/REJECTED với
 * ghi chú bắt buộc, chặn xử lý lại và ghi audit_logs (BR13).
 */
vi.mock('@/repositories', () => ({
  AuditLogRepository: { create: vi.fn() },
  ReportRepository: {
    list: vi.fn(),
    findById: vi.fn(),
    findDetailById: vi.fn(),
    updateStatus: vi.fn(),
    resolveTargets: vi.fn(),
  },
}));

import { ApiError } from '@/lib/http';
import { AuditLogRepository, ReportRepository } from '@/repositories';
import { AdminReportService } from './AdminReportService';

const CONTEXT = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

function makeReport(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    targetType: 'COMPANY',
    targetId: 5,
    reason: 'Thông tin sai sự thật',
    description: 'Mô tả chi tiết',
    status: 'PENDING',
    resolutionNote: null,
    handledBy: null,
    handledAt: null,
    createdAt: new Date('2026-01-10T00:00:00Z'),
    reporter: { id: 2, fullName: 'Nguyễn Văn A', email: 'a@sv.vn' },
    handler: null,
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
  vi.mocked(ReportRepository.updateStatus).mockResolvedValue(undefined as never);
  vi.mocked(ReportRepository.resolveTargets).mockResolvedValue([
    { id: 5, label: 'Acme', subtitle: 'hr@acme.vn', slug: 'acme' },
  ] as never);
});

describe('T19.2 — AdminReportService.list', () => {
  it('trả danh sách báo cáo kèm nhãn đối tượng và phân trang', async () => {
    vi.mocked(ReportRepository.list).mockResolvedValue({ rows: [makeReport()], count: 1 } as never);

    const result = await AdminReportService.list({ page: 1, pageSize: 12 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].targetLabel).toBe('Acme');
    expect(result.items[0].reporterName).toBe('Nguyễn Văn A');
    expect(result.totalPages).toBe(1);
  });
});

describe('T19.2 — AdminReportService.getDetail', () => {
  it('ném 404 khi không tìm thấy báo cáo', async () => {
    vi.mocked(ReportRepository.findDetailById).mockResolvedValue(null as never);
    await expectApiError(AdminReportService.getDetail(7), 404);
  });

  it('trả chi tiết kèm tóm tắt đối tượng bị báo cáo', async () => {
    vi.mocked(ReportRepository.findDetailById).mockResolvedValue(makeReport());

    const detail = await AdminReportService.getDetail(7);

    expect(detail.target.label).toBe('Acme');
    expect(detail.target.href).toBe('/companies/acme');
    expect(detail.target.exists).toBe(true);
  });
});

describe('T19.2 — AdminReportService.handle', () => {
  it('ném 422 khi quyết định không hợp lệ', async () => {
    await expectApiError(AdminReportService.handle(1, 7, { decision: 'MAYBE', resolutionNote: 'x' }, CONTEXT), 422);
  });

  it('ném 422 khi thiếu ghi chú xử lý', async () => {
    await expectApiError(AdminReportService.handle(1, 7, { decision: 'RESOLVED' }, CONTEXT), 422);
  });

  it('ném 404 khi báo cáo không tồn tại', async () => {
    vi.mocked(ReportRepository.findById).mockResolvedValue(null as never);
    await expectApiError(
      AdminReportService.handle(1, 7, { decision: 'RESOLVED', resolutionNote: 'Đã xử lý' }, CONTEXT),
      404,
    );
  });

  it('ném 409 khi báo cáo đã được xử lý', async () => {
    vi.mocked(ReportRepository.findById).mockResolvedValue(makeReport({ status: 'RESOLVED' }));
    await expectApiError(
      AdminReportService.handle(1, 7, { decision: 'RESOLVED', resolutionNote: 'Đã xử lý' }, CONTEXT),
      409,
    );
  });

  it('xử lý RESOLVED thành công: lưu ghi chú, ghi audit_logs', async () => {
    vi.mocked(ReportRepository.findById).mockResolvedValue(makeReport({ status: 'PENDING' }));
    vi.mocked(ReportRepository.findDetailById).mockResolvedValue(
      makeReport({ status: 'RESOLVED', handledBy: 1, resolutionNote: 'Đã xác minh vi phạm' }),
    );

    await AdminReportService.handle(
      1,
      7,
      { decision: 'RESOLVED', resolutionNote: 'Đã xác minh vi phạm' },
      CONTEXT,
    );

    expect(ReportRepository.updateStatus).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ status: 'RESOLVED', handledBy: 1, resolutionNote: 'Đã xác minh vi phạm' }),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'REPORT_RESOLVED', entityType: 'report', entityId: 7 }),
    );
  });

  it('xử lý REJECTED thành công: ghi audit_logs', async () => {
    vi.mocked(ReportRepository.findById).mockResolvedValue(makeReport({ status: 'PENDING' }));
    vi.mocked(ReportRepository.findDetailById).mockResolvedValue(
      makeReport({ status: 'REJECTED', handledBy: 1 }),
    );

    await AdminReportService.handle(1, 7, { decision: 'REJECTED', resolutionNote: 'Không vi phạm' }, CONTEXT);

    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'REPORT_REJECTED', entityId: 7 }),
    );
  });
});
