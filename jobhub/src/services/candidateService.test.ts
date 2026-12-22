import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T10 (Tìm kiếm & xem hồ sơ sinh viên — Nhà tuyển dụng).
 * Mock Repository để kiểm thử nghiệp vụ mà không cần CSDL thật, đồng thời xác nhận
 * DTO KHÔNG lộ thông tin liên hệ (BR09).
 */
vi.mock('@/repositories', () => ({
  CandidateRepository: {
    listCandidates: vi.fn(),
    listWithRelationsByIds: vi.fn(),
    findVisibleById: vi.fn(),
  },
}));

import { ApiError } from '@/lib/http';
import { CandidateRepository } from '@/repositories';
import { CandidateService } from './CandidateService';

async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

/** Người dùng kèm quan hệ hồ sơ giả lập (đủ trường cho DTO ứng viên). */
function makeCandidate(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    fullName: 'Nguyễn Văn A',
    avatarUrl: null,
    email: 'a@example.com',
    phone: '0900000000',
    studentProfile: {
      userId: 7,
      headline: 'Sinh viên CNTT',
      bio: 'Yêu thích lập trình web.',
      province: 'Hà Nội',
      desiredPosition: 'Frontend Developer',
      desiredSalaryMin: '8000000',
      desiredSalaryMax: '12000000',
      salaryCurrency: 'VND',
      profileVisibility: 'EMPLOYERS',
      updatedAt: new Date('2026-02-01T00:00:00Z'),
    },
    educations: [
      {
        id: 1,
        universityId: 1,
        majorId: 10,
        degree: 'Cử nhân',
        studyYear: 3,
        startYear: 2022,
        endYear: null,
        isCurrent: true,
        description: null,
        university: { id: 1, name: 'ĐH Bách Khoa' },
        major: { id: 10, name: 'Công nghệ thông tin' },
      },
    ],
    studentSkills: [
      {
        id: 1,
        skillId: 1,
        proficiency: 'ADVANCED',
        yearsExperience: '1.5',
        skill: { id: 1, name: 'React', category: 'TECHNICAL' },
      },
      {
        id: 2,
        skillId: 2,
        proficiency: 'BEGINNER',
        yearsExperience: '0.5',
        skill: { id: 2, name: 'Node.js', category: 'TECHNICAL' },
      },
    ],
    workPreferences: [{ workMode: 'ONSITE' }, { workMode: 'HYBRID' }],
    experiences: [
      {
        id: 1,
        companyName: 'Công ty XYZ',
        position: 'Thực tập sinh',
        employmentType: 'INTERNSHIP',
        description: null,
        startDate: '2025-06-01',
        endDate: null,
        isCurrent: true,
      },
    ],
    projects: [
      {
        id: 1,
        name: 'Website bán hàng',
        description: 'Dự án cá nhân',
        role: 'Fullstack',
        githubUrl: 'https://github.com/example',
        demoUrl: null,
        imageUrl: null,
        startDate: '2025-01-01',
        endDate: null,
        isFeatured: true,
        skills: [{ id: 1, name: 'React' }],
      },
    ],
    ...overrides,
  } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('T10.1 — CandidateService.list', () => {
  it('nạp quan hệ theo tập id, giữ đúng thứ tự phân trang và trả tổng số', async () => {
    vi.mocked(CandidateRepository.listCandidates).mockResolvedValue({
      rows: [{ id: 8 }, { id: 7 }],
      count: 2,
    } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([
      makeCandidate({ id: 7, fullName: 'Nguyễn Văn A' }),
      makeCandidate({ id: 8, fullName: 'Trần Thị B' }),
    ]);

    const result = await CandidateService.list({ page: 1, pageSize: 12 });

    expect(CandidateRepository.listCandidates).toHaveBeenCalledWith({ page: 1, pageSize: 12 });
    expect(CandidateRepository.listWithRelationsByIds).toHaveBeenCalledWith([8, 7]);
    expect(result.items.map((item) => item.userId)).toEqual([8, 7]);
    expect(result.total).toBe(2);
    expect(result.totalPages).toBe(1);
  });

  it('dựng Candidate Card: đếm kinh nghiệm/dự án, học vấn hiện tại và sắp kỹ năng theo trình độ', async () => {
    vi.mocked(CandidateRepository.listCandidates).mockResolvedValue({ rows: [{ id: 7 }], count: 1 } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([makeCandidate()]);

    const result = await CandidateService.list({ page: 1, pageSize: 12 });
    const item = result.items[0];

    expect(item.fullName).toBe('Nguyễn Văn A');
    expect(item.experienceCount).toBe(1);
    expect(item.projectCount).toBe(1);
    expect(item.workModes).toEqual(['ONSITE', 'HYBRID']);
    expect(item.currentEducation).toEqual({
      universityName: 'ĐH Bách Khoa',
      majorName: 'Công nghệ thông tin',
      degree: 'Cử nhân',
      studyYear: 3,
    });
    expect(item.skills[0]).toEqual({ skillId: 1, skillName: 'React', proficiency: 'ADVANCED' });
  });

  it('KHÔNG lộ email/số điện thoại của sinh viên trong DTO (BR09)', async () => {
    vi.mocked(CandidateRepository.listCandidates).mockResolvedValue({ rows: [{ id: 7 }], count: 1 } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([makeCandidate()]);

    const result = await CandidateService.list({ page: 1, pageSize: 12 });
    const item = result.items[0] as unknown as Record<string, unknown>;

    expect(item.email).toBeUndefined();
    expect(item.phone).toBeUndefined();
  });

  it('trả danh sách rỗng với totalPages = 1 khi không có hồ sơ phù hợp', async () => {
    vi.mocked(CandidateRepository.listCandidates).mockResolvedValue({ rows: [], count: 0 } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([]);

    const result = await CandidateService.list({ page: 2, pageSize: 6 });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(1);
    expect(CandidateRepository.listWithRelationsByIds).toHaveBeenCalledWith([]);
  });
});

describe('T10.2 — CandidateService.getDetail', () => {
  it('trả hồ sơ chi tiết đầy đủ, không chứa email/số điện thoại (BR09)', async () => {
    vi.mocked(CandidateRepository.findVisibleById).mockResolvedValue(makeCandidate());

    const detail = await CandidateService.getDetail(7);

    expect(detail.userId).toBe(7);
    expect(detail.bio).toBe('Yêu thích lập trình web.');
    expect(detail.profileVisibility).toBe('EMPLOYERS');
    expect(detail.desiredSalaryMin).toBe(8000000);
    expect(detail.educations).toHaveLength(1);
    expect(detail.educations[0]).toMatchObject({ universityName: 'ĐH Bách Khoa', isCurrent: true });
    expect(detail.skills[0]).toMatchObject({ skillName: 'React', proficiency: 'ADVANCED', yearsExperience: 1.5 });
    expect(detail.experiences[0]).toMatchObject({ companyName: 'Công ty XYZ', isCurrent: true });
    expect(detail.projects[0]).toMatchObject({ name: 'Website bán hàng', skillNames: ['React'] });
    expect(detail.updatedAt).toBe('2026-02-01T00:00:00.000Z');

    const raw = detail as unknown as Record<string, unknown>;
    expect(raw.email).toBeUndefined();
    expect(raw.phone).toBeUndefined();
  });

  it('ném 404 khi hồ sơ ngoài phạm vi hiển thị hoặc không tồn tại', async () => {
    vi.mocked(CandidateRepository.findVisibleById).mockResolvedValue(null);
    await expectApiError(CandidateService.getDetail(999), 404);
  });
});
