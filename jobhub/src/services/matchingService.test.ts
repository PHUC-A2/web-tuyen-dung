import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test cho T11 — Matching Engine:
 * - T11.1: công thức 6 tiêu chí (`evaluateMatch`), phân loại mức (`classifyMatch`),
 *   suy luận cấp bậc sinh viên (`inferStudentLevel`).
 * - T11.2: `MatchingService.recalculate` / `getConfig` (lưu kết quả, explanation, audit, lỗi).
 *
 * Mock toàn bộ Repository để kiểm thử nghiệp vụ mà không cần CSDL thật.
 */
vi.mock('@/lib/database', () => ({
  sequelize: { transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback({})) },
}));

vi.mock('@/repositories', () => ({
  AuditLogRepository: { create: vi.fn() },
  MatchingConfigurationRepository: {
    findActive: vi.fn(),
    getMaxVersion: vi.fn(),
    deactivateAll: vi.fn(),
    create: vi.fn(),
  },
  MatchingRepository: {
    listActiveJobs: vi.fn(),
    findActiveJob: vi.fn(),
    findJob: vi.fn(),
    listStudents: vi.fn(),
    findStudent: vi.fn(),
  },
  MatchingResultRepository: { upsert: vi.fn(), listSuggestedJobs: vi.fn(), listSuggestedCandidates: vi.fn() },
  JobRepository: { listWithRelationsByIds: vi.fn() },
  CandidateRepository: { listWithRelationsByIds: vi.fn() },
}));

vi.mock('./JobService', () => ({ JobService: { getManaged: vi.fn() } }));

import { ApiError } from '@/lib/http';
import {
  AuditLogRepository,
  CandidateRepository,
  JobRepository,
  MatchingConfigurationRepository,
  MatchingRepository,
  MatchingResultRepository,
} from '@/repositories';
import type { RequestContext } from '@/types/auth';
import type { MatchingThresholdsDto, MatchingWeightsDto } from '@/types/matching';
import { classifyMatch, evaluateMatch, inferStudentLevel } from './MatchingEngine';
import { JobService } from './JobService';
import { MatchingService } from './MatchingService';

const WEIGHTS: MatchingWeightsDto = { skill: 35, major: 25, level: 15, workMode: 10, location: 10, portfolio: 5 };
const THRESHOLDS: MatchingThresholdsDto = { veryHigh: 85, good: 70, fair: 50 };
const CONTEXT: RequestContext = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

/* -------------------------------------------------------------------------- */
/* T11.1 — công thức & hàm thuần                                             */
/* -------------------------------------------------------------------------- */

describe('T11.1 — MatchingEngine (công thức 6 tiêu chí)', () => {
  it('inferStudentLevel suy ra cấp bậc từ năm học', () => {
    expect(inferStudentLevel(1, true)).toBe('INTERN');
    expect(inferStudentLevel(2, true)).toBe('INTERN');
    expect(inferStudentLevel(3, true)).toBe('FRESHER');
    expect(inferStudentLevel(4, true)).toBe('FRESHER');
    expect(inferStudentLevel(5, true)).toBe('JUNIOR');
    expect(inferStudentLevel(null, true)).toBe('JUNIOR');
    expect(inferStudentLevel(null, false)).toBeNull();
  });

  it('classifyMatch phân loại theo ngưỡng cấu hình (BR08)', () => {
    expect(classifyMatch(90, THRESHOLDS)).toBe('VERY_HIGH');
    expect(classifyMatch(85, THRESHOLDS)).toBe('VERY_HIGH');
    expect(classifyMatch(70, THRESHOLDS)).toBe('GOOD');
    expect(classifyMatch(50, THRESHOLDS)).toBe('FAIR');
    expect(classifyMatch(49.99, THRESHOLDS)).toBe('LOW');
  });

  it('evaluateMatch đạt 100 điểm khi hồ sơ khớp toàn bộ tiêu chí', () => {
    const evaluation = evaluateMatch(
      {
        jobId: 1,
        jobLevel: 'FRESHER',
        workMode: 'ONSITE',
        province: 'Hà Nội',
        skills: [{ skillId: 1, skillName: 'React', requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE' }],
        majors: [{ majorId: 10, relevance: 'REQUIRED' }],
      },
      {
        studentId: 5,
        province: 'Hà Nội',
        currentMajorId: 10,
        majorIds: [10],
        studyYear: 3,
        hasEducation: true,
        skills: [{ skillId: 1, skillName: 'React', proficiency: 'ADVANCED' }],
        workModes: ['ONSITE'],
        projects: [{ id: 1, isFeatured: true, skillIds: [1] }],
      },
      WEIGHTS,
      THRESHOLDS,
    );

    expect(evaluation.skillScore).toBe(100);
    expect(evaluation.majorScore).toBe(100);
    expect(evaluation.levelScore).toBe(100);
    expect(evaluation.workModeScore).toBe(100);
    expect(evaluation.locationScore).toBe(100);
    expect(evaluation.portfolioScore).toBe(100);
    expect(evaluation.totalScore).toBe(100);
    expect(evaluation.level).toBe('VERY_HIGH');
    expect(evaluation.explanation.skills.matched).toEqual(['React']);
    expect(evaluation.explanation.skills.missing).toEqual([]);
  });

  it('evaluateMatch trừ điểm khi thiếu kỹ năng bắt buộc (BR08 missing)', () => {
    const evaluation = evaluateMatch(
      {
        jobId: 1,
        jobLevel: 'FRESHER',
        workMode: 'ONSITE',
        province: 'Hà Nội',
        skills: [{ skillId: 1, skillName: 'React', requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE' }],
        majors: [{ majorId: 10, relevance: 'REQUIRED' }],
      },
      {
        studentId: 5,
        province: 'Hà Nội',
        currentMajorId: 10,
        majorIds: [10],
        studyYear: 3,
        hasEducation: true,
        skills: [],
        workModes: ['ONSITE'],
        projects: [{ id: 1, isFeatured: true, skillIds: [1] }],
      },
      WEIGHTS,
      THRESHOLDS,
    );

    expect(evaluation.skillScore).toBe(0);
    expect(evaluation.totalScore).toBe(65);
    expect(evaluation.level).toBe('FAIR');
    expect(evaluation.explanation.skills.missing).toEqual(['React']);
  });

  it('evaluateMatch chấm ngành không khớp là 30 điểm', () => {
    const evaluation = evaluateMatch(
      {
        jobId: 1,
        jobLevel: 'FRESHER',
        workMode: 'ONSITE',
        province: 'Hà Nội',
        skills: [{ skillId: 1, skillName: 'React', requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE' }],
        majors: [{ majorId: 10, relevance: 'REQUIRED' }],
      },
      {
        studentId: 5,
        province: 'Hà Nội',
        currentMajorId: 99,
        majorIds: [99],
        studyYear: 3,
        hasEducation: true,
        skills: [{ skillId: 1, skillName: 'React', proficiency: 'ADVANCED' }],
        workModes: ['ONSITE'],
        projects: [{ id: 1, isFeatured: true, skillIds: [1] }],
      },
      WEIGHTS,
      THRESHOLDS,
    );

    expect(evaluation.majorScore).toBe(30);
    expect(evaluation.totalScore).toBe(82.5);
    expect(evaluation.level).toBe('GOOD');
  });

  it('evaluateMatch xử lý hợp lý khi sinh viên thiếu toàn bộ dữ liệu', () => {
    const evaluation = evaluateMatch(
      {
        jobId: 1,
        jobLevel: 'FRESHER',
        workMode: 'ONSITE',
        province: 'Hà Nội',
        skills: [{ skillId: 1, skillName: 'React', requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE' }],
        majors: [{ majorId: 10, relevance: 'REQUIRED' }],
      },
      {
        studentId: 5,
        province: null,
        currentMajorId: null,
        majorIds: [],
        studyYear: null,
        hasEducation: false,
        skills: [],
        workModes: [],
        projects: [],
      },
      WEIGHTS,
      THRESHOLDS,
    );

    expect(evaluation.skillScore).toBe(0);
    expect(evaluation.majorScore).toBe(50);
    expect(evaluation.levelScore).toBe(50);
    expect(evaluation.workModeScore).toBe(50);
    expect(evaluation.locationScore).toBe(50);
    expect(evaluation.portfolioScore).toBe(0);
    expect(evaluation.totalScore).toBe(30);
    expect(evaluation.level).toBe('LOW');
  });

  it('evaluateMatch không trừ điểm khi tin không ràng buộc kỹ năng/ngành', () => {
    const evaluation = evaluateMatch(
      { jobId: 1, jobLevel: 'JUNIOR', workMode: 'REMOTE', province: null, skills: [], majors: [] },
      {
        studentId: 5,
        province: null,
        currentMajorId: null,
        majorIds: [],
        studyYear: 5,
        hasEducation: true,
        skills: [],
        workModes: ['REMOTE'],
        projects: [],
      },
      WEIGHTS,
      THRESHOLDS,
    );

    expect(evaluation.skillScore).toBe(100);
    expect(evaluation.majorScore).toBe(100);
    expect(evaluation.levelScore).toBe(100);
    expect(evaluation.workModeScore).toBe(100);
    expect(evaluation.locationScore).toBe(100);
  });
});

/* -------------------------------------------------------------------------- */
/* T11.2 — MatchingService.recalculate / getConfig                            */
/* -------------------------------------------------------------------------- */

/** Cấu hình Matching đang áp dụng (trọng số mặc định, giá trị DECIMAL dạng chuỗi). */
function makeConfig(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    version: 1,
    skillWeight: '35.00',
    majorWeight: '25.00',
    levelWeight: '15.00',
    workModeWeight: '10.00',
    locationWeight: '10.00',
    portfolioWeight: '5.00',
    thresholdVeryHigh: '85.00',
    thresholdGood: '70.00',
    thresholdFair: '50.00',
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  } as never;
}

/** Tin tuyển dụng kèm quan hệ cho công thức Matching. */
function makeJob(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    jobLevel: 'FRESHER',
    workMode: 'ONSITE',
    province: 'Hà Nội',
    jobSkills: [
      { skillId: 1, requirementType: 'REQUIRED', minProficiency: 'INTERMEDIATE', skill: { id: 1, name: 'React' } },
    ],
    jobMajors: [{ majorId: 10, relevance: 'REQUIRED' }],
    ...overrides,
  } as never;
}

/** Sinh viên kèm quan hệ cho công thức Matching. */
function makeStudent(overrides: Record<string, unknown> = {}) {
  return {
    id: 5,
    studentProfile: { province: 'Hà Nội' },
    educations: [{ majorId: 10, studyYear: 3, isCurrent: true }],
    studentSkills: [{ skillId: 1, proficiency: 'ADVANCED', skill: { id: 1, name: 'React' } }],
    workPreferences: [{ workMode: 'ONSITE' }],
    projects: [{ id: 1, isFeatured: true, skills: [{ id: 1 }] }],
    ...overrides,
  } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);
});

describe('T11 — MatchingService.getConfig', () => {
  it('trả DTO cấu hình đang áp dụng (chuyển DECIMAL sang số)', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());

    const config = await MatchingService.getConfig();

    expect(config.id).toBe(1);
    expect(config.weights).toEqual(WEIGHTS);
    expect(config.thresholds).toEqual(THRESHOLDS);
    expect(config.createdAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('ném 500 khi chưa có cấu hình Matching đang áp dụng', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(null);
    await expectApiError(MatchingService.getConfig(), 500);
  });
});

describe('T19.1 — MatchingService.saveConfig', () => {
  const VALID_INPUT = {
    weights: { skill: 40, major: 20, level: 15, workMode: 10, location: 10, portfolio: 5 },
    thresholds: { veryHigh: 85, good: 70, fair: 50 },
  };

  it('ném 422 khi tổng trọng số khác 100', async () => {
    await expectApiError(
      MatchingService.saveConfig(7, { ...VALID_INPUT, weights: { ...VALID_INPUT.weights, skill: 50 } }, CONTEXT),
      422,
    );
    expect(MatchingConfigurationRepository.create).not.toHaveBeenCalled();
  });

  it('ném 422 khi ngưỡng không giảm dần', async () => {
    await expectApiError(
      MatchingService.saveConfig(
        7,
        { ...VALID_INPUT, thresholds: { veryHigh: 60, good: 70, fair: 50 } },
        CONTEXT,
      ),
      422,
    );
    expect(MatchingConfigurationRepository.create).not.toHaveBeenCalled();
  });

  it('lưu thành công: tạo version mới, vô hiệu hóa bản cũ và ghi audit', async () => {
    vi.mocked(MatchingConfigurationRepository.getMaxVersion).mockResolvedValue(1);
    vi.mocked(MatchingConfigurationRepository.create).mockResolvedValue(
      makeConfig({ id: 2, version: 2, isActive: true }),
    );

    const result = await MatchingService.saveConfig(7, VALID_INPUT, CONTEXT);

    expect(MatchingConfigurationRepository.deactivateAll).toHaveBeenCalled();
    expect(MatchingConfigurationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        version: 2,
        skillWeight: 40,
        majorWeight: 20,
        isActive: true,
        createdBy: 7,
      }),
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'MATCHING_CONFIG_UPDATED', entityId: 2 }),
    );
    expect(result.version).toBe(2);
    expect(result.weights).toEqual(WEIGHTS);
  });
});

describe('T11.2 — MatchingService.recalculate', () => {
  it('ném 422 khi scope không hợp lệ', async () => {
    await expectApiError(MatchingService.recalculate(1, { scope: 'INVALID' }, CONTEXT), 422);
    expect(MatchingConfigurationRepository.findActive).not.toHaveBeenCalled();
  });

  it('ném 422 khi scope PAIR thiếu jobId/studentId', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    await expectApiError(MatchingService.recalculate(1, { scope: 'PAIR' }, CONTEXT), 422);
  });

  it('ném 500 khi chưa có cấu hình Matching', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(null);
    await expectApiError(MatchingService.recalculate(1, { scope: 'ALL' }, CONTEXT), 500);
  });

  it('ném 404 khi tin tuyển dụng không tồn tại', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingRepository.findActiveJob).mockResolvedValue(null);
    vi.mocked(MatchingRepository.findJob).mockResolvedValue(null);

    await expectApiError(MatchingService.recalculate(1, { scope: 'JOB', jobId: 99 }, CONTEXT), 404);
  });

  it('ném 409 khi tin không ở trạng thái đang hoạt động', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingRepository.findActiveJob).mockResolvedValue(null);
    vi.mocked(MatchingRepository.findJob).mockResolvedValue(makeJob());

    await expectApiError(MatchingService.recalculate(1, { scope: 'JOB', jobId: 1 }, CONTEXT), 409);
    expect(MatchingResultRepository.upsert).not.toHaveBeenCalled();
  });

  it('ném 404 khi sinh viên không tồn tại', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingRepository.findStudent).mockResolvedValue(null);

    await expectApiError(MatchingService.recalculate(1, { scope: 'STUDENT', studentId: 99 }, CONTEXT), 404);
  });

  it('scope PAIR lưu một bản ghi mới và ghi audit (BR07/BR13)', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingRepository.findActiveJob).mockResolvedValue(makeJob());
    vi.mocked(MatchingRepository.findStudent).mockResolvedValue(makeStudent());
    vi.mocked(MatchingResultRepository.upsert).mockResolvedValue({ created: true });

    const result = await MatchingService.recalculate(1, { scope: 'PAIR', jobId: 1, studentId: 5 }, CONTEXT);

    expect(MatchingResultRepository.upsert).toHaveBeenCalledTimes(1);
    const input = vi.mocked(MatchingResultRepository.upsert).mock.calls[0][0];
    expect(input).toMatchObject({ studentId: 5, jobId: 1, configId: 1, totalScore: 100 });
    const explanation = input.explanation as { skills?: unknown; major?: unknown } | null;
    expect(explanation?.skills).toBeDefined();
    expect(explanation?.major).toBeDefined();
    expect(result).toMatchObject({ scope: 'PAIR', configId: 1, pairs: 1, created: 1, updated: 0 });
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'MATCHING_RECALCULATED', entityId: 1 }),
    );
  });

  it('scope STUDENT tính lại theo từng tin đang hoạt động và đếm created/updated', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingRepository.findStudent).mockResolvedValue(makeStudent());
    vi.mocked(MatchingRepository.listActiveJobs).mockResolvedValue([
      makeJob({ id: 1 }),
      makeJob({ id: 2 }),
    ] as never);
    vi.mocked(MatchingResultRepository.upsert)
      .mockResolvedValueOnce({ created: true })
      .mockResolvedValueOnce({ created: false });

    const result = await MatchingService.recalculate(1, { scope: 'STUDENT', studentId: 5 }, CONTEXT);

    expect(MatchingResultRepository.upsert).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ scope: 'STUDENT', pairs: 2, created: 1, updated: 1 });
  });

  it('scope ALL tính tích Descartes giữa tin đang hoạt động và sinh viên', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingRepository.listActiveJobs).mockResolvedValue([
      makeJob({ id: 1 }),
      makeJob({ id: 2 }),
    ] as never);
    vi.mocked(MatchingRepository.listStudents).mockResolvedValue([
      makeStudent({ id: 5 }),
      makeStudent({ id: 6 }),
    ] as never);
    vi.mocked(MatchingResultRepository.upsert).mockResolvedValue({ created: true });

    const result = await MatchingService.recalculate(1, { scope: 'ALL' }, CONTEXT);

    expect(MatchingResultRepository.upsert).toHaveBeenCalledTimes(4);
    expect(result).toMatchObject({ scope: 'ALL', pairs: 4, created: 4, updated: 0 });
  });

  it('audit lỗi không làm hỏng luồng tính lại chính (BR13)', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingRepository.findActiveJob).mockResolvedValue(makeJob());
    vi.mocked(MatchingRepository.findStudent).mockResolvedValue(makeStudent());
    vi.mocked(MatchingResultRepository.upsert).mockResolvedValue({ created: true });
    vi.mocked(AuditLogRepository.create).mockRejectedValue(new Error('audit down'));
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const result = await MatchingService.recalculate(1, { scope: 'PAIR', jobId: 1, studentId: 5 }, CONTEXT);

    expect(result.pairs).toBe(1);
    consoleSpy.mockRestore();
  });
});

/* -------------------------------------------------------------------------- */
/* T12/T13 — Danh sách gợi ý (gợi ý việc làm & gợi ý ứng viên)               */
/* -------------------------------------------------------------------------- */

/** Một dòng `matching_results` (DECIMAL dạng chuỗi) đã tính sẵn. */
function makeResultRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    studentId: 5,
    jobId: 1,
    configId: 1,
    totalScore: '90.00',
    explanation: { skills: { score: 90, reason: 'Đáp ứng 1/1 kỹ năng.' } },
    ...overrides,
  } as never;
}

/** Tin tuyển dụng kèm quan hệ tối thiểu để dựng Job Card. */
function makeJobCard(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    companyId: 1,
    slug: 'frontend-developer',
    title: 'Frontend Developer',
    company: null,
    industry: null,
    jobSkills: [],
    employmentType: 'FULL_TIME',
    jobLevel: 'FRESHER',
    workMode: 'ONSITE',
    salaryMin: '1000',
    salaryMax: '2000',
    salaryCurrency: 'VND',
    isSalaryNegotiable: false,
    location: 'Hà Nội',
    province: 'Hà Nội',
    deadline: '2030-01-01',
    status: 'PUBLISHED',
    publishedAt: new Date('2026-01-01T00:00:00Z'),
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  } as never;
}

/** Sinh viên kèm quan hệ tối thiểu để dựng Candidate Card. */
function makeCandidateStub(overrides: Record<string, unknown> = {}) {
  return {
    id: 5,
    fullName: 'Nguyễn Văn A',
    avatarUrl: null,
    studentProfile: {
      province: 'Hà Nội',
      headline: 'Frontend Developer',
      desiredPosition: 'Frontend',
      profileVisibility: 'PUBLIC',
    },
    educations: [],
    studentSkills: [],
    workPreferences: [],
    experiences: [],
    projects: [],
    ...overrides,
  } as never;
}

describe('T12 — MatchingService.listSuggestedJobs', () => {
  it('xếp hạng theo điểm giảm dần và suy ra mức phù hợp (BR04/BR08)', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingResultRepository.listSuggestedJobs).mockResolvedValue({
      rows: [
        makeResultRow({ id: 1, jobId: 2, totalScore: '90.00' }),
        makeResultRow({ id: 2, jobId: 1, totalScore: '60.00', explanation: null }),
      ],
      count: 2,
    } as never);
    vi.mocked(JobRepository.listWithRelationsByIds).mockResolvedValue([
      makeJobCard({ id: 1 }),
      makeJobCard({ id: 2 }),
    ] as never);

    const result = await MatchingService.listSuggestedJobs(5, { page: 1, pageSize: 9 });

    expect(JobRepository.listWithRelationsByIds).toHaveBeenCalledWith([2, 1]);
    expect(result.items.map((item) => item.job.id)).toEqual([2, 1]);
    expect(result.items[0].score).toBe(90);
    expect(result.items[0].level).toBe('VERY_HIGH');
    expect(result.items[1].score).toBe(60);
    expect(result.items[1].level).toBe('FAIR');
    expect(result.items[1].explanation).toBeNull();
    expect(result).toMatchObject({ page: 1, pageSize: 9, total: 2, totalPages: 1 });
  });

  it('lọc theo mức "GOOD" quy đổi thành khoảng điểm [good, veryHigh)', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingResultRepository.listSuggestedJobs).mockResolvedValue({ rows: [], count: 0 } as never);
    vi.mocked(JobRepository.listWithRelationsByIds).mockResolvedValue([] as never);

    await MatchingService.listSuggestedJobs(5, { level: 'GOOD', page: 2, pageSize: 6 });

    expect(MatchingResultRepository.listSuggestedJobs).toHaveBeenCalledWith(5, {
      configId: 1,
      scoreMin: 70,
      scoreMax: 85,
      page: 2,
      pageSize: 6,
    });
  });

  it('trả danh sách rỗng khi sinh viên chưa có kết quả phù hợp', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingResultRepository.listSuggestedJobs).mockResolvedValue({ rows: [], count: 0 } as never);
    vi.mocked(JobRepository.listWithRelationsByIds).mockResolvedValue([] as never);

    const result = await MatchingService.listSuggestedJobs(5, { page: 1, pageSize: 9 });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(1);
  });

  it('ném 500 khi chưa có cấu hình Matching đang áp dụng', async () => {
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(null);
    await expectApiError(MatchingService.listSuggestedJobs(5, { page: 1, pageSize: 9 }), 500);
  });
});

describe('T13 — MatchingService.listSuggestedCandidates', () => {
  it('ném 422 khi thiếu jobId', async () => {
    await expectApiError(
      MatchingService.listSuggestedCandidates(9, { jobId: null, page: 1, pageSize: 9 }),
      422,
    );
    expect(JobService.getManaged).not.toHaveBeenCalled();
  });

  it('ném 404 khi tin không thuộc quyền nhà tuyển dụng (BR03)', async () => {
    vi.mocked(JobService.getManaged).mockRejectedValue(new ApiError(404, 'Không tìm thấy tin tuyển dụng.'));
    await expectApiError(
      MatchingService.listSuggestedCandidates(9, { jobId: 7, page: 1, pageSize: 9 }),
      404,
    );
  });

  it('ném 409 khi tin không ở trạng thái đang hoạt động', async () => {
    vi.mocked(JobService.getManaged).mockResolvedValue({ status: 'DRAFT', isExpired: false } as never);
    await expectApiError(
      MatchingService.listSuggestedCandidates(9, { jobId: 7, page: 1, pageSize: 9 }),
      409,
    );
    expect(MatchingResultRepository.listSuggestedCandidates).not.toHaveBeenCalled();
  });

  it('xếp hạng ứng viên theo điểm giảm dần kèm lý do (BR09/BR08)', async () => {
    vi.mocked(JobService.getManaged).mockResolvedValue({ status: 'PUBLISHED', isExpired: false } as never);
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingResultRepository.listSuggestedCandidates).mockResolvedValue({
      rows: [
        makeResultRow({ id: 1, studentId: 6, totalScore: '88.00' }),
        makeResultRow({ id: 2, studentId: 5, totalScore: '55.00', explanation: null }),
      ],
      count: 2,
    } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([
      makeCandidateStub({ id: 5 }),
      makeCandidateStub({ id: 6 }),
    ] as never);

    const result = await MatchingService.listSuggestedCandidates(9, { jobId: 7, page: 1, pageSize: 9 });

    expect(JobService.getManaged).toHaveBeenCalledWith(9, 7);
    expect(CandidateRepository.listWithRelationsByIds).toHaveBeenCalledWith([6, 5]);
    expect(result.items.map((item) => item.candidate.userId)).toEqual([6, 5]);
    expect(result.items[0].score).toBe(88);
    expect(result.items[0].level).toBe('VERY_HIGH');
    expect(result.items[1].level).toBe('FAIR');
    expect(result).toMatchObject({ page: 1, pageSize: 9, total: 2, totalPages: 1 });
  });

  it('lọc theo mức "FAIR" quy đổi thành khoảng điểm [fair, good)', async () => {
    vi.mocked(JobService.getManaged).mockResolvedValue({ status: 'PUBLISHED', isExpired: false } as never);
    vi.mocked(MatchingConfigurationRepository.findActive).mockResolvedValue(makeConfig());
    vi.mocked(MatchingResultRepository.listSuggestedCandidates).mockResolvedValue({ rows: [], count: 0 } as never);
    vi.mocked(CandidateRepository.listWithRelationsByIds).mockResolvedValue([] as never);

    await MatchingService.listSuggestedCandidates(9, { jobId: 7, level: 'FAIR', page: 1, pageSize: 9 });

    expect(MatchingResultRepository.listSuggestedCandidates).toHaveBeenCalledWith(7, {
      configId: 1,
      scoreMin: 50,
      scoreMax: 70,
      page: 1,
      pageSize: 9,
    });
  });
});
