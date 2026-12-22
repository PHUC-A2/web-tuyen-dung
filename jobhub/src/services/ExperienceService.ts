import { ApiError } from '@/lib/http';
import { hasErrors, validateExperienceInput } from '@/lib/validation';
import { StudentExperienceRepository } from '@/repositories';
import { toExperienceDto } from './profileMappers';
import type { StudentExperience } from '@/models';
import type { ExperienceDto } from '@/types/profile';

/**
 * Nghiệp vụ kinh nghiệm làm việc (T05.2 / UC04):
 * CRUD `student_experiences`; ràng buộc end_date ≥ start_date, is_current loại trừ end_date.
 * BR02: chỉ chủ hồ sơ được thao tác.
 */
export class ExperienceService {
  static async list(userId: number): Promise<ExperienceDto[]> {
    const records = await StudentExperienceRepository.listByStudent(userId);
    return records.map(toExperienceDto);
  }

  private static async findOwned(userId: number, id: number): Promise<StudentExperience> {
    const record = await StudentExperienceRepository.findById(id);
    if (!record || record.studentId !== userId) {
      throw new ApiError(404, 'Không tìm thấy kinh nghiệm làm việc.');
    }
    return record;
  }

  static async create(userId: number, input: Record<string, unknown>): Promise<ExperienceDto> {
    const { values, errors } = validateExperienceInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu kinh nghiệm không hợp lệ.', errors);
    }

    const created = await StudentExperienceRepository.create({ studentId: userId, ...values });
    const full = await ExperienceService.findOwned(userId, created.id);
    return toExperienceDto(full);
  }

  static async update(
    userId: number,
    id: number,
    input: Record<string, unknown>,
  ): Promise<ExperienceDto> {
    await ExperienceService.findOwned(userId, id);

    const { values, errors } = validateExperienceInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu kinh nghiệm không hợp lệ.', errors);
    }

    await StudentExperienceRepository.update(id, values);
    const full = await ExperienceService.findOwned(userId, id);
    return toExperienceDto(full);
  }

  static async remove(userId: number, id: number): Promise<void> {
    await ExperienceService.findOwned(userId, id);
    await StudentExperienceRepository.deleteById(id);
  }
}
