import type { SavedCandidate, User } from '@/models';
import { ApiError } from '@/lib/http';
import { hasErrors, validateSavedCandidateInput } from '@/lib/validation';
import { CandidateRepository, CompanyRepository, SavedCandidateRepository } from '@/repositories';
import type { CandidateListItemDto } from '@/types/candidate';
import type { SavedCandidateDto, SavedCandidateListDto, SavedCandidateListQuery } from '@/types/savedCandidate';
import { toCandidateListItemDto, type CandidateUser } from './CandidateService';

/**
 * Nghiệp vụ lưu hồ sơ sinh viên tiềm năng (T15.1 — UC16).
 *
 * Chống lưu trùng bằng UNIQUE (employer_user_id, student_id) và chỉ cho lưu hồ sơ trong
 * phạm vi được phép xem (BR09).
 */

type SavedCandidateWithStudent = SavedCandidate & { student?: User | null };

function toTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** Thẻ ứng viên tối thiểu khi chưa nạp được hồ sơ đầy đủ (hồ sơ đã chuyển sang riêng tư). */
function fallbackCandidate(saved: SavedCandidateWithStudent): CandidateListItemDto {
  return {
    userId: saved.studentId,
    fullName: saved.student?.fullName ?? 'Ứng viên',
    avatarUrl: saved.student?.avatarUrl ?? null,
    headline: null,
    province: null,
    desiredPosition: null,
    currentEducation: null,
    skills: [],
    workModes: [],
    experienceCount: 0,
    projectCount: 0,
  };
}

export class SavedCandidateService {
  /** Nạp thẻ ứng viên (Candidate Card — BR09) cho tập id sinh viên đã lưu. */
  private static async loadCandidates(ids: number[]): Promise<Map<number, CandidateListItemDto>> {
    const uniqueIds = Array.from(new Set(ids));
    const users = (await CandidateRepository.listWithRelationsByIds(uniqueIds)) as CandidateUser[];
    return new Map(users.map((user) => [user.id, toCandidateListItemDto(user)]));
  }

  /** T15.1 — danh sách hồ sơ đã lưu của nhà tuyển dụng (lọc theo tên & phân trang). */
  static async list(userId: number, query: SavedCandidateListQuery): Promise<SavedCandidateListDto> {
    const { rows, count } = await SavedCandidateRepository.listByEmployer(userId, query);
    const candidates = await SavedCandidateService.loadCandidates(rows.map((row) => row.studentId));

    return {
      items: rows.map((row) => {
        const saved = row as SavedCandidateWithStudent;
        return {
          id: saved.id,
          candidate: candidates.get(saved.studentId) ?? fallbackCandidate(saved),
          savedAt: saved.createdAt.toISOString(),
        } satisfies SavedCandidateDto;
      }),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** Chặn thao tác khi doanh nghiệp của nhà tuyển dụng đang bị khóa. */
  private static async assertCompanyActive(userId: number): Promise<void> {
    const company = await CompanyRepository.findByOwnerUserId(userId);
    if (company?.status === 'LOCKED') {
      throw new ApiError(
        403,
        'Doanh nghiệp của bạn đang bị khóa. Mọi thao tác quản lý hồ sơ đã lưu tạm thời dừng.',
      );
    }
  }

  /** T15.1 — lưu hồ sơ: chỉ lưu hồ sơ trong phạm vi quyền (BR09), chống trùng. */
  static async save(userId: number, input: Record<string, unknown>): Promise<SavedCandidateDto> {
    await SavedCandidateService.assertCompanyActive(userId);
    const { values, errors } = validateSavedCandidateInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu lưu hồ sơ không hợp lệ.', errors);
    }

    const student = (await CandidateRepository.findVisibleById(values.studentId as number)) as CandidateUser | null;
    if (!student) {
      throw new ApiError(404, 'Không tìm thấy hồ sơ ứng viên hoặc hồ sơ không được phép xem.');
    }

    const existing = await SavedCandidateRepository.findByEmployerAndStudent(userId, student.id);
    if (existing) {
      throw new ApiError(409, 'Bạn đã lưu hồ sơ ứng viên này.');
    }

    const saved = (await SavedCandidateRepository.create({
      employerUserId: userId,
      studentId: student.id,
    })) as SavedCandidateWithStudent;

    return {
      id: saved.id,
      candidate: toCandidateListItemDto(student),
      savedAt: saved.createdAt.toISOString(),
    };
  }

  /** T15.1 — bỏ lưu hồ sơ; 404 nếu hồ sơ chưa từng được lưu. */
  static async unsave(userId: number, studentId: number): Promise<void> {
    await SavedCandidateService.assertCompanyActive(userId);
    const removed = await SavedCandidateRepository.remove(userId, studentId);
    if (removed === 0) {
      throw new ApiError(404, 'Hồ sơ ứng viên chưa được lưu.');
    }
  }
}
