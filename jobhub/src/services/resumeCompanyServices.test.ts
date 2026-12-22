import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T06 (CV Builder / Tải lên / Xác nhận) và T07 (Hồ sơ doanh nghiệp).
 * Mock toàn bộ Repository, transaction, xuất PDF, lưu/đọc tệp và trích xuất văn bản
 * để kiểm thử logic nghiệp vụ mà không cần CSDL hay hệ thống tệp thật.
 */
vi.mock('@/lib/database', () => ({
  sequelize: {
    transaction: vi.fn(async (callback: (transaction: unknown) => unknown) => callback({ id: 'tx' })),
  },
}));

vi.mock('@/lib/resume-pdf', () => ({
  generateResumePdf: vi.fn(),
}));

vi.mock('@/lib/upload', () => ({
  saveCvUpload: vi.fn(),
  deleteUploadFile: vi.fn(),
}));

vi.mock('@/lib/resume-extract', () => ({
  RESUME_PARSER_VERSION: 'test-parser-v1',
  extractResumeText: vi.fn(),
  parseResumeText: vi.fn(),
}));

vi.mock('node:fs/promises', () => ({
  readFile: vi.fn(),
  mkdir: vi.fn(),
  writeFile: vi.fn(),
}));

vi.mock('@/repositories', () => ({
  ResumeRepository: {
    listByStudent: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    archive: vi.fn(),
    clearDefault: vi.fn(),
  },
  ResumeAnalysisRepository: {
    create: vi.fn(),
    update: vi.fn(),
    findById: vi.fn(),
    findLatestByResumeId: vi.fn(),
  },
  CompanyRepository: {
    findByOwnerUserId: vi.fn(),
    findBySlug: vi.fn(),
    findByTaxCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateVerification: vi.fn(),
  },
  CatalogRepository: {
    findActiveIndustryById: vi.fn(),
    findActiveUniversityByName: vi.fn(),
    findActiveMajorByName: vi.fn(),
    findActiveSkillByName: vi.fn(),
  },
  AuditLogRepository: { create: vi.fn() },
  StudentEducationRepository: { create: vi.fn(), clearCurrent: vi.fn(), listByStudent: vi.fn() },
  StudentExperienceRepository: { create: vi.fn(), listByStudent: vi.fn() },
  StudentProjectRepository: { create: vi.fn(), listByStudent: vi.fn() },
  StudentSkillRepository: { create: vi.fn(), listByStudent: vi.fn(), findByStudentAndSkill: vi.fn() },
  StudentProfileRepository: { findByUserId: vi.fn() },
  UserRepository: { findById: vi.fn() },
}));

vi.mock('./NotificationService', () => ({
  NotificationService: { companyVerificationSubmittedToAdmins: vi.fn() },
}));

import { ApiError } from '@/lib/http';
import { generateResumePdf } from '@/lib/resume-pdf';
import { parseResumeText, extractResumeText } from '@/lib/resume-extract';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import {
  AuditLogRepository,
  CatalogRepository,
  CompanyRepository,
  ResumeAnalysisRepository,
  ResumeRepository,
  StudentEducationRepository,
  StudentExperienceRepository,
  StudentProjectRepository,
  StudentSkillRepository,
} from '@/repositories';
import { CompanyService } from './CompanyService';
import { NotificationService } from './NotificationService';
import { ResumeAnalysisService } from './ResumeAnalysisService';
import { ResumeService } from './ResumeService';
import type { RequestContext } from '@/types/auth';

/** Assert một promise ném ApiError với đúng status. */
async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

/** Bản ghi `resumes` giả lập (đủ trường cho `toResumeDto`). */
function makeResume(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    studentId: 1,
    title: 'CV của tôi',
    sourceType: 'BUILT',
    originalFileUrl: null,
    generatedFileUrl: null,
    contentJson: {
      template: 'CLASSIC',
      fullName: 'Nguyễn Văn A',
      headline: null,
      email: 'a@b.c',
      phone: null,
      address: null,
      summary: null,
      skills: [],
      educations: [],
      experiences: [],
      projects: [],
    },
    isDefault: false,
    status: 'ACTIVE',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
    ...overrides,
  } as never;
}

/** Bản ghi `resume_analyses` giả lập (đủ trường cho `toResumeAnalysisDto`). */
function makeAnalysis(overrides: Record<string, unknown> = {}) {
  return {
    id: 5,
    resumeId: 1,
    status: 'COMPLETED',
    extractedText: 'text',
    extractedData: null,
    confirmedData: null,
    confidenceData: null,
    parserVersion: 'test-parser-v1',
    errorMessage: null,
    startedAt: null,
    completedAt: null,
    confirmedAt: null,
    createdAt: new Date('2026-01-03T00:00:00Z'),
    ...overrides,
  } as never;
}

/** Bản ghi `companies` giả lập (đủ trường cho `toCompanyDto`). */
function makeCompany(overrides: Record<string, unknown> = {}) {
  return {
    id: 3,
    ownerUserId: 1,
    industryId: 1,
    name: 'Công ty ABC',
    slug: 'cong-ty-abc',
    taxCode: null,
    description: null,
    website: null,
    logoUrl: null,
    email: null,
    phone: null,
    address: null,
    province: null,
    verificationStatus: 'PENDING',
    verifiedAt: null,
    rejectionReason: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
    industry: { id: 1, name: 'Công nghệ thông tin' },
    ...overrides,
  } as never;
}

const CONTEXT: RequestContext = { ipAddress: '127.0.0.1', userAgent: 'vitest' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('T06.1 — ResumeService', () => {
  it('list trả danh sách DTO', async () => {
    vi.mocked(ResumeRepository.listByStudent).mockResolvedValue([makeResume()]);
    const items = await ResumeService.list(1);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('CV của tôi');
    expect(items[0].sourceType).toBe('BUILT');
  });

  it('getDetail ném 404 khi CV không tồn tại', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(null);
    await expectApiError(ResumeService.getDetail(1, 99), 404);
  });

  it('getDetail ném 404 khi CV thuộc sinh viên khác (BR03)', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ studentId: 2 }));
    await expectApiError(ResumeService.getDetail(1, 1), 404);
  });

  it('create ném 422 khi thiếu tên CV', async () => {
    await expectApiError(ResumeService.create(1, { title: '', content: {} }), 422);
    expect(ResumeRepository.create).not.toHaveBeenCalled();
  });

  it('create đặt CV đầu tiên làm mặc định trong transaction', async () => {
    vi.mocked(ResumeRepository.listByStudent).mockResolvedValue([]);
    vi.mocked(ResumeRepository.create).mockResolvedValue(makeResume({ isDefault: true }));

    const created = await ResumeService.create(1, {
      title: 'CV mới',
      content: { template: 'MODERN' },
      isDefault: false,
    });

    expect(ResumeRepository.clearDefault).toHaveBeenCalledWith(1, expect.anything());
    expect(ResumeRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ studentId: 1, isDefault: true, sourceType: 'BUILT' }),
      expect.anything(),
    );
    expect(created.isDefault).toBe(true);
  });

  it('setDefault xóa cờ mặc định cũ rồi đặt CV mới', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ isDefault: true }));

    await ResumeService.setDefault(1, 1);

    expect(ResumeRepository.clearDefault).toHaveBeenCalledWith(1, expect.anything());
    expect(ResumeRepository.update).toHaveBeenCalledWith(1, { isDefault: true }, expect.anything());
  });

  it('remove lưu trữ CV (archive) thay vì xóa cứng', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume());
    await ResumeService.remove(1, 1);
    expect(ResumeRepository.archive).toHaveBeenCalledWith(1);
  });

  it('exportPdf ném 422 khi CV không có nội dung', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ contentJson: null }));
    await expectApiError(ResumeService.exportPdf(1, 1), 422);
    expect(generateResumePdf).not.toHaveBeenCalled();
  });

  it('exportPdf sinh tệp và cập nhật generated_file_url', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume());
    vi.mocked(generateResumePdf).mockResolvedValue(Buffer.from('pdf'));
    vi.mocked(mkdir).mockResolvedValue(undefined);
    vi.mocked(writeFile).mockResolvedValue(undefined);

    const result = await ResumeService.exportPdf(1, 1);

    expect(generateResumePdf).toHaveBeenCalled();
    expect(writeFile).toHaveBeenCalled();
    expect(ResumeRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ generatedFileUrl: expect.stringMatching(/^\/uploads\/resumes\/.+\.pdf$/) }),
    );
    expect(result.id).toBe(1);
  });
});

describe('T06.2/T06.3 — ResumeAnalysisService', () => {
  it('analyze ném 404 khi CV không thuộc người dùng', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(null);
    await expectApiError(ResumeAnalysisService.analyze(1, 9), 404);
  });

  it('analyze ném 422 khi CV không có tệp đính kèm', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ originalFileUrl: null }));
    await expectApiError(ResumeAnalysisService.analyze(1, 1), 422);
  });

  it('analyze chạy trích xuất và trả về bản phân tích COMPLETED', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(
      makeResume({ sourceType: 'UPLOADED', originalFileUrl: '/uploads/resumes/a.pdf' }),
    );
    vi.mocked(readFile).mockResolvedValue(Buffer.from('pdf'));
    vi.mocked(ResumeAnalysisRepository.create).mockResolvedValue(makeAnalysis({ status: 'PENDING' }));
    vi.mocked(extractResumeText).mockResolvedValue('Nguyễn Văn A');
    vi.mocked(parseResumeText).mockReturnValue({
      data: {
        fullName: 'Nguyễn Văn A',
        email: null,
        phone: null,
        summary: null,
        educations: [],
        skills: [],
        experiences: [],
        projects: [],
      },
      confidence: { fullName: 0.9 },
    });
    vi.mocked(ResumeAnalysisRepository.findById).mockResolvedValue(
      makeAnalysis({ extractedText: 'Nguyễn Văn A' }),
    );

    const result = await ResumeAnalysisService.analyze(1, 1);

    expect(result.status).toBe('COMPLETED');
    expect(result.extractedText).toBe('Nguyễn Văn A');
    expect(ResumeAnalysisRepository.update).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ status: 'COMPLETED', extractedText: 'Nguyễn Văn A' }),
    );
  });

  it('analyze ghi FAILED khi không trích xuất được văn bản (bản scan)', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(
      makeResume({ sourceType: 'UPLOADED', originalFileUrl: '/uploads/resumes/a.pdf' }),
    );
    vi.mocked(readFile).mockResolvedValue(Buffer.from('pdf'));
    vi.mocked(ResumeAnalysisRepository.create).mockResolvedValue(makeAnalysis({ status: 'PENDING' }));
    vi.mocked(extractResumeText).mockResolvedValue('');
    vi.mocked(ResumeAnalysisRepository.findById).mockResolvedValue(
      makeAnalysis({ status: 'FAILED', errorMessage: 'Không trích xuất được văn bản' }),
    );

    const result = await ResumeAnalysisService.analyze(1, 1);

    expect(result.status).toBe('FAILED');
    expect(ResumeAnalysisRepository.update).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ status: 'FAILED', errorMessage: expect.any(String) }),
    );
  });

  it('getAnalysis ném 404 khi CV chưa có bản phân tích', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ sourceType: 'UPLOADED' }));
    vi.mocked(ResumeAnalysisRepository.findLatestByResumeId).mockResolvedValue(null);
    await expectApiError(ResumeAnalysisService.getAnalysis(1, 1), 404);
  });

  it('confirm ném 409 khi bản phân tích chưa COMPLETED', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ sourceType: 'UPLOADED' }));
    vi.mocked(ResumeAnalysisRepository.findLatestByResumeId).mockResolvedValue(makeAnalysis({ status: 'PROCESSING' }));
    await expectApiError(ResumeAnalysisService.confirm(1, 1, { confirmedData: {} }), 409);
  });

  it('confirm ném 422 khi thiếu confirmedData', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ sourceType: 'UPLOADED' }));
    vi.mocked(ResumeAnalysisRepository.findLatestByResumeId).mockResolvedValue(makeAnalysis());
    await expectApiError(ResumeAnalysisService.confirm(1, 1, {}), 422);
  });

  it('confirm ghi dữ liệu vào hồ sơ và chuyển CONFIRMED (BR06)', async () => {
    vi.mocked(ResumeRepository.findById).mockResolvedValue(makeResume({ sourceType: 'UPLOADED' }));
    vi.mocked(ResumeAnalysisRepository.findLatestByResumeId).mockResolvedValue(makeAnalysis());
    vi.mocked(CatalogRepository.findActiveUniversityByName).mockResolvedValue({ id: 10 } as never);
    vi.mocked(CatalogRepository.findActiveMajorByName).mockResolvedValue({ id: 20 } as never);
    vi.mocked(CatalogRepository.findActiveSkillByName).mockImplementation(async (name: string) =>
      name === 'React' ? ({ id: 30 } as never) : null,
    );
    vi.mocked(StudentSkillRepository.findByStudentAndSkill).mockResolvedValue(null);
    vi.mocked(ResumeAnalysisRepository.findById).mockResolvedValue(
      makeAnalysis({ status: 'CONFIRMED', confirmedData: { fullName: 'A' } }),
    );

    const result = await ResumeAnalysisService.confirm(1, 1, {
      confirmedData: {
        fullName: 'Nguyễn Văn A',
        educations: [
          { school: 'ĐH Bách Khoa', major: 'CNTT', degree: 'Kỹ sư', startYear: 2021, endYear: 2025, isCurrent: false },
        ],
        skills: [{ name: 'React' }, { name: 'Không tồn tại' }],
        experiences: [
          { companyName: 'ABC', position: 'Thực tập sinh', startDate: '2023-06-01', isCurrent: false, description: null },
        ],
        projects: [{ name: 'JobHub', role: 'Dev', description: null }],
      },
    });

    expect(result.applied).toEqual({ education: 1, skill: 1, experience: 1, project: 1 });
    expect(result.skipped).toHaveLength(1);
    expect(StudentEducationRepository.create).toHaveBeenCalledTimes(1);
    expect(StudentSkillRepository.create).toHaveBeenCalledTimes(1);
    expect(StudentExperienceRepository.create).toHaveBeenCalledTimes(1);
    expect(StudentProjectRepository.create).toHaveBeenCalledTimes(1);
    expect(ResumeAnalysisRepository.update).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ status: 'CONFIRMED' }),
      expect.anything(),
    );
    expect(result.analysis.status).toBe('CONFIRMED');
  });
});

describe('T07.1 — CompanyService', () => {
  it('getDetail trả null khi chưa có hồ sơ', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null);
    expect(await CompanyService.getDetail(1)).toBeNull();
  });

  it('save ném 422 khi thiếu tên doanh nghiệp', async () => {
    await expectApiError(CompanyService.save(1, { industryId: 1 }), 422);
    expect(CompanyRepository.create).not.toHaveBeenCalled();
  });

  it('save ném 422 khi lĩnh vực không tồn tại trong danh mục', async () => {
    vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue(null);
    await expectApiError(CompanyService.save(1, { name: 'ABC', industryId: 99 }), 422);
  });

  it('save ném 409 khi slug đã được sử dụng', async () => {
    vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null);
    vi.mocked(CompanyRepository.findBySlug).mockResolvedValue({ id: 88 } as never);
    await expectApiError(CompanyService.save(1, { name: 'ABC', slug: 'abc', industryId: 1 }), 409);
  });

  it('save ném 409 khi mã số thuế đã được sử dụng', async () => {
    vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null);
    vi.mocked(CompanyRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(CompanyRepository.findByTaxCode).mockResolvedValue({ id: 77 } as never);
    await expectApiError(
      CompanyService.save(1, { name: 'ABC', slug: 'abc', taxCode: '0123456789', industryId: 1 }),
      409,
    );
  });

  it('save tạo mới hồ sơ và trả DTO', async () => {
    vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(CompanyRepository.findByOwnerUserId)
      .mockResolvedValueOnce(null)
      .mockResolvedValue(makeCompany());
    vi.mocked(CompanyRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(CompanyRepository.findByTaxCode).mockResolvedValue(null);
    vi.mocked(CompanyRepository.create).mockResolvedValue(makeCompany());

    const saved = await CompanyService.save(1, { name: 'Công ty ABC', industryId: 1 });

    expect(CompanyRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ ownerUserId: 1, name: 'Công ty ABC', slug: 'cong-ty-abc' }),
    );
    expect(saved.name).toBe('Công ty ABC');
    expect(saved.industryName).toBe('Công nghệ thông tin');
  });

  it('save cập nhật hồ sơ đã tồn tại', async () => {
    vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany({ id: 3 }));
    vi.mocked(CompanyRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(CompanyRepository.findByTaxCode).mockResolvedValue(null);

    await CompanyService.save(1, { name: 'Công ty ABC', slug: 'cong-ty-abc', industryId: 1 });

    expect(CompanyRepository.update).toHaveBeenCalledWith(3, expect.objectContaining({ name: 'Công ty ABC' }));
    expect(CompanyRepository.create).not.toHaveBeenCalled();
  });

  it('save ném 403 khi hồ sơ doanh nghiệp đang bị khóa', async () => {
    vi.mocked(CatalogRepository.findActiveIndustryById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany({ status: 'LOCKED' }));

    await expectApiError(CompanyService.save(1, { name: 'Công ty ABC', industryId: 1 }), 403);
    expect(CompanyRepository.update).not.toHaveBeenCalled();
    expect(CompanyRepository.create).not.toHaveBeenCalled();
  });
});

describe('T07.2 — CompanyService.submitVerification', () => {
  it('ném 404 khi chưa có hồ sơ doanh nghiệp', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(null);
    await expectApiError(CompanyService.submitVerification(1, CONTEXT), 404);
  });

  it('ném 409 khi hồ sơ đã VERIFIED', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(
      makeCompany({ verificationStatus: 'VERIFIED' }),
    );
    await expectApiError(CompanyService.submitVerification(1, CONTEXT), 409);
    expect(CompanyRepository.updateVerification).not.toHaveBeenCalled();
  });

  it('ném 403 khi hồ sơ doanh nghiệp đang bị khóa', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId).mockResolvedValue(makeCompany({ status: 'LOCKED' }));
    await expectApiError(CompanyService.submitVerification(1, CONTEXT), 403);
    expect(CompanyRepository.updateVerification).not.toHaveBeenCalled();
  });

  it('gửi xác minh → PENDING và ghi audit log (BR13)', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId)
      .mockResolvedValueOnce(makeCompany({ verificationStatus: 'REJECTED', rejectionReason: 'Thiếu giấy phép' }))
      .mockResolvedValue(makeCompany({ verificationStatus: 'PENDING' }));
    vi.mocked(AuditLogRepository.create).mockResolvedValue(undefined as never);

    const result = await CompanyService.submitVerification(1, CONTEXT);

    expect(CompanyRepository.updateVerification).toHaveBeenCalledWith(
      3,
      expect.objectContaining({ verificationStatus: 'PENDING', rejectionReason: null }),
      expect.anything(),
    );
    expect(NotificationService.companyVerificationSubmittedToAdmins).toHaveBeenCalledWith(
      'Công ty ABC',
      3,
      expect.anything(),
    );
    expect(AuditLogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'COMPANY_VERIFICATION_SUBMITTED', entityId: 3 }),
    );
    expect(result.verificationStatus).toBe('PENDING');
  });

  it('vẫn thành công khi ghi audit log lỗi', async () => {
    vi.mocked(CompanyRepository.findByOwnerUserId)
      .mockResolvedValueOnce(makeCompany({ verificationStatus: 'REJECTED' }))
      .mockResolvedValue(makeCompany({ verificationStatus: 'PENDING' }));
    vi.mocked(AuditLogRepository.create).mockRejectedValue(new Error('db down'));

    await expect(CompanyService.submitVerification(1, CONTEXT)).resolves.toMatchObject({
      verificationStatus: 'PENDING',
    });
  });
});
