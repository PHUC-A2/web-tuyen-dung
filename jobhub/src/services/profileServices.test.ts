import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Mock hoàn toàn tầng Repository để test logic nghiệp vụ T04/T05 mà không cần CSDL.
 * Mọi hàm đều là `vi.fn()` nên có thể điều khiển kết quả trả về cho từng case.
 */
vi.mock('@/repositories', () => ({
  CatalogRepository: {
    findActiveSkillById: vi.fn(),
    listActiveByIds: vi.fn(),
    findActiveUniversityById: vi.fn(),
    findActiveMajorById: vi.fn(),
  },
  StudentSkillRepository: {
    listByStudent: vi.fn(),
    findById: vi.fn(),
    findByStudentAndSkill: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteById: vi.fn(),
  },
  StudentEducationRepository: {
    listByStudent: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteById: vi.fn(),
    clearCurrent: vi.fn(),
  },
  StudentExperienceRepository: {
    listByStudent: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteById: vi.fn(),
  },
  StudentProjectRepository: {
    listByStudent: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteById: vi.fn(),
    setSkills: vi.fn(),
  },
  StudentWorkPreferenceRepository: {
    listByStudent: vi.fn(),
    replaceAll: vi.fn(),
    add: vi.fn(),
    remove: vi.fn(),
  },
  UserRepository: { findById: vi.fn(), updateProfileInfo: vi.fn() },
  StudentProfileRepository: { findByUserId: vi.fn(), upsert: vi.fn() },
}));

import { ApiError } from '@/lib/http';
import {
  CatalogRepository,
  StudentEducationRepository,
  StudentExperienceRepository,
  StudentProjectRepository,
  StudentSkillRepository,
  StudentWorkPreferenceRepository,
  StudentProfileRepository,
  UserRepository,
} from '@/repositories';
import { EducationService } from './EducationService';
import { ExperienceService } from './ExperienceService';
import { ProfileService } from './ProfileService';
import { ProjectService } from './ProjectService';
import { StudentSkillService } from './StudentSkillService';
import { WorkPreferenceService } from './WorkPreferenceService';

/** Assert một promise ném ApiError với đúng status. */
async function expectApiError(promise: Promise<unknown>, status: number): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((error: unknown) => {
    expect((error as ApiError).status).toBe(status);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('T04.1 — ProfileService', () => {
  it('getDetail trả DTO khi tìm thấy người dùng', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue({
      id: 1,
      email: 'a@b.c',
      fullName: 'Nguyễn Văn A',
      phone: null,
      avatarUrl: null,
      role: 'STUDENT',
    } as never);
    vi.mocked(StudentProfileRepository.findByUserId).mockResolvedValue(null);

    const detail = await ProfileService.getDetail(1);
    expect(detail.user.fullName).toBe('Nguyễn Văn A');
    expect(detail.profile).toBeNull();
  });

  it('getDetail ném 404 khi không có người dùng', async () => {
    vi.mocked(UserRepository.findById).mockResolvedValue(null);
    await expectApiError(ProfileService.getDetail(999), 404);
  });

  it('updateProfile ném 422 khi lương min > max', async () => {
    await expectApiError(
      ProfileService.updateProfile(1, {
        fullName: 'A',
        desiredSalaryMin: 20,
        desiredSalaryMax: 10,
        profileVisibility: 'PUBLIC',
      }),
      422,
    );
    expect(StudentProfileRepository.upsert).not.toHaveBeenCalled();
  });

  it('updateProfile lưu dữ liệu và trả hồ sơ đã cập nhật', async () => {
    vi.mocked(UserRepository.updateProfileInfo).mockResolvedValue(undefined as never);
    vi.mocked(StudentProfileRepository.upsert).mockResolvedValue(undefined as never);
    vi.mocked(UserRepository.findById).mockResolvedValue({
      id: 1,
      email: 'a@b.c',
      fullName: 'Trần Thị B',
      phone: null,
      avatarUrl: null,
      role: 'STUDENT',
    } as never);
    vi.mocked(StudentProfileRepository.findByUserId).mockResolvedValue(null);

    const detail = await ProfileService.updateProfile(1, {
      fullName: 'Trần Thị B',
      profileVisibility: 'PRIVATE',
    });

    expect(UserRepository.updateProfileInfo).toHaveBeenCalledOnce();
    expect(detail.user.fullName).toBe('Trần Thị B');
  });
});

describe('T04.2 — EducationService', () => {
  const catalogOk = () => {
    vi.mocked(CatalogRepository.findActiveUniversityById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(CatalogRepository.findActiveMajorById).mockResolvedValue({ id: 2 } as never);
  };

  it('create đang học thì xoá cờ "hiện tại" của các mục cũ', async () => {
    catalogOk();
    vi.mocked(StudentEducationRepository.clearCurrent).mockResolvedValue(undefined as never);
    vi.mocked(StudentEducationRepository.create).mockResolvedValue({ id: 20 } as never);
    vi.mocked(StudentEducationRepository.findById).mockResolvedValue({
      id: 20,
      studentId: 1,
      universityId: 1,
      majorId: 2,
      degree: null,
      studyYear: null,
      startYear: 2021,
      endYear: null,
      isCurrent: true,
      description: null,
      university: { name: 'ĐH Bách Khoa' },
      major: { name: 'CNTT' },
    } as never);

    const dto = await EducationService.create(1, { universityId: 1, majorId: 2, startYear: 2021, isCurrent: true });

    expect(StudentEducationRepository.clearCurrent).toHaveBeenCalledWith(1);
    expect(dto.universityName).toBe('ĐH Bách Khoa');
    expect(dto.isCurrent).toBe(true);
  });

  it('create ném 422 khi trường/ngành không có trong danh mục', async () => {
    vi.mocked(CatalogRepository.findActiveUniversityById).mockResolvedValue(null);
    vi.mocked(CatalogRepository.findActiveMajorById).mockResolvedValue({ id: 2 } as never);

    await expectApiError(
      EducationService.create(1, { universityId: 1, majorId: 2, startYear: 2021, endYear: 2024 }),
      422,
    );
    expect(StudentEducationRepository.create).not.toHaveBeenCalled();
  });

  it('remove ném 404 khi mục học vấn không thuộc sở hữu (BR02)', async () => {
    vi.mocked(StudentEducationRepository.findById).mockResolvedValue({
      id: 5,
      studentId: 2,
    } as never);

    await expectApiError(EducationService.remove(1, 5), 404);
    expect(StudentEducationRepository.deleteById).not.toHaveBeenCalled();
  });
});

describe('T05.1 — StudentSkillService', () => {
  const fullSkill = {
    id: 10,
    studentId: 1,
    skillId: 5,
    proficiency: 'ADVANCED',
    yearsExperience: 3,
    skill: { name: 'React', category: 'TECHNICAL' },
  };

  it('create thành công trả DTO kỹ năng', async () => {
    vi.mocked(CatalogRepository.findActiveSkillById).mockResolvedValue({ id: 5 } as never);
    vi.mocked(StudentSkillRepository.findByStudentAndSkill).mockResolvedValue(null);
    vi.mocked(StudentSkillRepository.create).mockResolvedValue({ id: 10 } as never);
    vi.mocked(StudentSkillRepository.findById).mockResolvedValue(fullSkill as never);

    const dto = await StudentSkillService.create(1, {
      skillId: 5,
      proficiency: 'ADVANCED',
      yearsExperience: 3,
    });

    expect(dto).toEqual({
      id: 10,
      skillId: 5,
      skillName: 'React',
      skillCategory: 'TECHNICAL',
      proficiency: 'ADVANCED',
      yearsExperience: 3,
    });
  });

  it('create ném 409 khi kỹ năng đã tồn tại (chống trùng UNIQUE)', async () => {
    vi.mocked(CatalogRepository.findActiveSkillById).mockResolvedValue({ id: 5 } as never);
    vi.mocked(StudentSkillRepository.findByStudentAndSkill).mockResolvedValue({ id: 99 } as never);

    await expectApiError(
      StudentSkillService.create(1, { skillId: 5, proficiency: 'ADVANCED', yearsExperience: 3 }),
      409,
    );
  });

  it('create ném 422 khi kỹ năng không hoạt động trong danh mục', async () => {
    vi.mocked(CatalogRepository.findActiveSkillById).mockResolvedValue(null);

    await expectApiError(
      StudentSkillService.create(1, { skillId: 5, proficiency: 'ADVANCED', yearsExperience: 3 }),
      422,
    );
  });
});

describe('T05.2 — ExperienceService', () => {
  const full = {
    id: 30,
    studentId: 1,
    companyName: 'ABC',
    position: 'Dev',
    employmentType: 'FULL_TIME',
    description: null,
    startDate: '2023-01-01',
    endDate: '2023-12-31',
    isCurrent: false,
  };

  it('create thành công', async () => {
    vi.mocked(StudentExperienceRepository.create).mockResolvedValue({ id: 30 } as never);
    vi.mocked(StudentExperienceRepository.findById).mockResolvedValue(full as never);

    const dto = await ExperienceService.create(1, {
      companyName: 'ABC',
      position: 'Dev',
      employmentType: 'FULL_TIME',
      startDate: '2023-01-01',
      endDate: '2023-12-31',
    });
    expect(dto.companyName).toBe('ABC');
  });

  it('create ném 422 khi ngày kết thúc nhỏ hơn ngày bắt đầu', async () => {
    await expectApiError(
      ExperienceService.create(1, {
        companyName: 'ABC',
        position: 'Dev',
        employmentType: 'FULL_TIME',
        startDate: '2023-01-01',
        endDate: '2022-01-01',
      }),
      422,
    );
  });

  it('update ném 404 khi không thuộc sở hữu (BR02)', async () => {
    vi.mocked(StudentExperienceRepository.findById).mockResolvedValue({ id: 30, studentId: 2 } as never);
    await expectApiError(
      ExperienceService.update(1, 30, {
        companyName: 'ABC',
        position: 'Dev',
        employmentType: 'FULL_TIME',
        startDate: '2023-01-01',
        isCurrent: true,
      }),
      404,
    );
  });
});

describe('T05.3 — ProjectService', () => {
  const full = {
    id: 40,
    studentId: 1,
    name: 'JobHub',
    description: null,
    role: null,
    githubUrl: null,
    demoUrl: null,
    imageUrl: null,
    startDate: null,
    endDate: null,
    isFeatured: true,
    skills: [
      { id: 1, name: 'React' },
      { id: 2, name: 'Node' },
    ],
  };

  it('create gán nhiều kỹ năng và trả DTO', async () => {
    vi.mocked(CatalogRepository.listActiveByIds).mockResolvedValue([{ id: 1 }, { id: 2 }] as never);
    vi.mocked(StudentProjectRepository.create).mockResolvedValue({ id: 40 } as never);
    vi.mocked(StudentProjectRepository.setSkills).mockResolvedValue(undefined as never);
    vi.mocked(StudentProjectRepository.findById).mockResolvedValue(full as never);

    const dto = await ProjectService.create(1, { name: 'JobHub', skillIds: [1, 2], isFeatured: true });

    expect(StudentProjectRepository.setSkills).toHaveBeenCalledWith(40, [1, 2]);
    expect(dto.skillIds).toEqual([1, 2]);
    expect(dto.skillNames).toEqual(['React', 'Node']);
    expect(dto.isFeatured).toBe(true);
  });

  it('create ném 422 khi có kỹ năng không tồn tại trong danh mục', async () => {
    vi.mocked(CatalogRepository.listActiveByIds).mockResolvedValue([{ id: 1 }] as never);

    await expectApiError(ProjectService.create(1, { name: 'X', skillIds: [1, 2] }), 422);
    expect(StudentProjectRepository.create).not.toHaveBeenCalled();
  });

  it('remove ném 404 khi dự án không thuộc sở hữu (BR02)', async () => {
    vi.mocked(StudentProjectRepository.findById).mockResolvedValue({ id: 40, studentId: 2 } as never);
    await expectApiError(ProjectService.remove(1, 40), 404);
  });
});

describe('T05.4 — WorkPreferenceService', () => {
  it('replaceAll lưu nhiều hình thức (đã loại trùng) và trả danh sách', async () => {
    vi.mocked(StudentWorkPreferenceRepository.replaceAll).mockResolvedValue(undefined as never);
    vi.mocked(StudentWorkPreferenceRepository.listByStudent).mockResolvedValue([
      { workMode: 'ONSITE' },
      { workMode: 'REMOTE' },
    ] as never);

    const result = await WorkPreferenceService.replaceAll(1, {
      workModes: ['ONSITE', 'REMOTE', 'onsite'],
    });

    expect(StudentWorkPreferenceRepository.replaceAll).toHaveBeenCalledWith(1, ['ONSITE', 'REMOTE']);
    expect(result).toEqual([{ workMode: 'ONSITE' }, { workMode: 'REMOTE' }]);
  });

  it('replaceAll ném 422 khi hình thức không hợp lệ', async () => {
    await expectApiError(WorkPreferenceService.replaceAll(1, { workModes: ['BAD'] }), 422);
    expect(StudentWorkPreferenceRepository.replaceAll).not.toHaveBeenCalled();
  });

  it('remove ném 422 khi thiếu work_mode hợp lệ', async () => {
    await expectApiError(WorkPreferenceService.remove(1, { workMode: 'NOPE' }), 422);
  });
});
