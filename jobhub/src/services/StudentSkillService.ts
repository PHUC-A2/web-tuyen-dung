import { ApiError } from '@/lib/http';
import { hasErrors, validateStudentSkillInput } from '@/lib/validation';
import { CatalogRepository, StudentSkillRepository } from '@/repositories';
import { toStudentSkillDto } from './profileMappers';
import type { StudentSkill } from '@/models';
import type { StudentSkillDto } from '@/types/profile';

/**
 * Nghiệp vụ kỹ năng của sinh viên (T05.1 / UC04):
 * CRUD `student_skills` với ràng buộc UNIQUE (student_id, skill_id).
 * BR02: chỉ chủ hồ sơ được thao tác.
 */
export class StudentSkillService {
  static async list(userId: number): Promise<StudentSkillDto[]> {
    const records = await StudentSkillRepository.listByStudent(userId);
    return records.map(toStudentSkillDto);
  }

  /** Xác thực kỹ năng thuộc sở hữu của sinh viên; 404 nếu không. */
  private static async findOwned(userId: number, id: number): Promise<StudentSkill> {
    const record = await StudentSkillRepository.findById(id);
    if (!record || record.studentId !== userId) {
      throw new ApiError(404, 'Không tìm thấy kỹ năng.');
    }
    return record;
  }

  static async create(userId: number, input: Record<string, unknown>): Promise<StudentSkillDto> {
    const { values, errors } = validateStudentSkillInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu kỹ năng không hợp lệ.', errors);
    }

    const skill = await CatalogRepository.findActiveSkillById(values.skillId);
    if (!skill) {
      throw new ApiError(422, 'Dữ liệu kỹ năng không hợp lệ.', {
        skillId: 'Kỹ năng không tồn tại trong danh mục.',
      });
    }

    const existing = await StudentSkillRepository.findByStudentAndSkill(userId, values.skillId);
    if (existing) {
      throw new ApiError(409, 'Kỹ năng này đã có trong hồ sơ của bạn.', {
        skillId: 'Kỹ năng đã tồn tại.',
      });
    }

    const created = await StudentSkillRepository.create({
      studentId: userId,
      skillId: values.skillId,
      proficiency: values.proficiency,
      yearsExperience: values.yearsExperience,
    });

    const full = await StudentSkillService.findOwned(userId, created.id);
    return toStudentSkillDto(full);
  }

  static async update(
    userId: number,
    id: number,
    input: Record<string, unknown>,
  ): Promise<StudentSkillDto> {
    const record = await StudentSkillService.findOwned(userId, id);

    // Kỹ năng không đổi khi cập nhật; chỉ điều chỉnh trình độ và số năm kinh nghiệm.
    const { values, errors } = validateStudentSkillInput({ ...input, skillId: record.skillId });
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu kỹ năng không hợp lệ.', errors);
    }

    await StudentSkillRepository.update(id, {
      proficiency: values.proficiency,
      yearsExperience: values.yearsExperience,
    });

    const full = await StudentSkillService.findOwned(userId, id);
    return toStudentSkillDto(full);
  }

  static async remove(userId: number, id: number): Promise<void> {
    await StudentSkillService.findOwned(userId, id);
    await StudentSkillRepository.deleteById(id);
  }
}
