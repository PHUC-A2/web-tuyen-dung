import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T15.1 (Lưu hồ sơ tiềm năng — UC16).
 * Mock Repository để kiểm thử nghiệp vụ mà không cần CSDL thật; xác nhận BR09
 * (chỉ lưu hồ sơ trong phạm vi được phép xem) và chặn lưu trùng.
 */
vi.mock('@/repositories', () => ({
  CandidateRepository: { listWithRelationsByIds: vi.fn(), findVisibleById: vi.fn() },
  CompanyRepository: { findByOwnerUserId: vi.fn() },
  SavedCandidateRepository: {
    findByEmployerAndStudent: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
    listByEmployer: vi.fn(),
    listSavedStudentIds: vi.fn(),
  },
}));

import { ApiError } from '@/lib/http';
import { CandidateRepository, CompanyRepository, SavedCandidateRepository } from '@/repositories';
import { SavedCandidateService } from './SavedCandidateService';

async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

const candidateUser = { id: 7, fullName: 'Nguyễn Văn A', avatarUrl: null } as never;

beforeEach(() => {
  vi.clearAllMocks();
  // Mặc định không có doanh nghiệp bị khóa cho hầu hết các ca kiểm thử.
  vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null as never);
});

describe('T15.1 — SavedCandidateService.save', () => {
  it('lưu hồ sơ thành công: trả thẻ ứng viên và thời điểm lưu', async () => {
    const savedAt = new Date('2026-02-02T00:00:00Z');
    vi.mocked(CandidateRepository.findVisibleById).mockResolvedValue(candidateUser);
    vi.mocked(SavedCandidateRepository.findByEmployerAndStudent).mockResolvedValue(null as never);
    vi.mocked(SavedCandidateRepository.create).mockResolvedValue({
      id: 555,
      studentId: 7,
      createdAt: savedAt,
    } as never);

    const result = await SavedCandidateService.save(9, { studentId: 7 });

    expect(result.id).toBe(555);
    expect(result.candidate.userId).toBe(7);
    expect(result.candidate.fullName).toBe('Nguyễn Văn A');
    expect(result.savedAt).toBe(savedAt.toISOString());
  });

  it('ném 422 khi thiếu ứng viên', async () => {
    await expectApiError(SavedCandidateService.save(9, {}), 422);
  });

  it('ném 404 khi hồ sơ không tồn tại hoặc không được phép xem (BR09)', async () => {
    vi.mocked(CandidateRepository.findVisibleById).mockResolvedValue(null as never);
    await expectApiError(SavedCandidateService.save(9, { studentId: 7 }), 404);
  });

  it('chặn lưu trùng: 409 khi hồ sơ đã được lưu', async () => {
    vi.mocked(CandidateRepository.findVisibleById).mockResolvedValue(candidateUser);
    vi.mocked(SavedCandidateRepository.findByEmployerAndStudent).mockResolvedValue({ id: 1 } as never);

    await expectApiError(SavedCandidateService.save(9, { studentId: 7 }), 409);
  });

  it('ném 403 khi doanh nghiệp của nhà tuyển dụng đang bị khóa', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5, status: 'LOCKED' } as never);

    await expectApiError(SavedCandidateService.save(9, { studentId: 7 }), 403);
    expect(CandidateRepository.findVisibleById).not.toHaveBeenCalled();
  });
});

describe('T15.1 — SavedCandidateService.list', () => {
  it('trả danh sách hồ sơ đã lưu kèm phân trang', async () => {
    const savedAt = new Date('2026-02-03T00:00:00Z');
    vi.mocked(SavedCandidateRepository.listByEmployer).mockResolvedValue({
      rows: [{ id: 555, studentId: 7, createdAt: savedAt }],
      count: 1,
    } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([candidateUser] as never);

    const result = await SavedCandidateService.list(9, { page: 1, pageSize: 12 });

    expect(result.items[0].id).toBe(555);
    expect(result.items[0].candidate.userId).toBe(7);
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});

describe('T15.1 — SavedCandidateService.unsave', () => {
  it('bỏ lưu thành công khi bản ghi tồn tại', async () => {
    vi.mocked(SavedCandidateRepository.remove).mockResolvedValue(1 as never);

    await expect(SavedCandidateService.unsave(9, 7)).resolves.toBeUndefined();
    expect(SavedCandidateRepository.remove).toHaveBeenCalledWith(9, 7);
  });

  it('ném 404 khi hồ sơ chưa từng được lưu', async () => {
    vi.mocked(SavedCandidateRepository.remove).mockResolvedValue(0 as never);
    await expectApiError(SavedCandidateService.unsave(9, 7), 404);
  });

  it('ném 403 khi doanh nghiệp của nhà tuyển dụng đang bị khóa', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue({ id: 5, status: 'LOCKED' } as never);

    await expectApiError(SavedCandidateService.unsave(9, 7), 403);
    expect(SavedCandidateRepository.remove).not.toHaveBeenCalled();
  });
});
