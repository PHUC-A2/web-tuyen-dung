import { ApiError } from '@/lib/http';
import { hasErrors, validateEducationInput } from '@/lib/validation';
import { CatalogRepository, StudentEducationRepository } from '@/repositories';
import { toEducationDto } from './profileMappers';
import type { StudentEducation } from '@/models';
import type { EducationDto } from '@/types/profile';

/**
 * Nghiệp vụ quá trình học vấn (T04.2 / UC03):
 * CRUD `student_educations` với ràng buộc end_year ≥ start_year và tối đa một mục "đang học".
 * BR02: chỉ chủ hồ sơ được thao tác.
 */
export class EducationService {
  static async list(userId: number): Promise<EducationDto[]> {
    const records = await StudentEducationRepository.listByStudent(userId);
    return records.map(toEducationDto);
  }

  /** Xác thực mục học vấn thuộc sở hữu của sinh viên; 404 nếu không. */
  private static async findOwned(userId: number, id: number): Promise<StudentEducation> {
    const record = await StudentEducationRepository.findById(id);
    if (!record || record.studentId !== userId) {
      throw new ApiError(404, 'Không tìm thấy mục học vấn.');
    }
    return record;
  }

  /** Kiểm tra trường/ngành được chọn có tồn tại trong danh mục. */
  private static async assertCatalogValues(universityId: number, majorId: number): Promise<void> {
    const [university, major] = await Promise.all([
      CatalogRepository.findActiveUniversityById(universityId),
      CatalogRepository.findActiveMajorById(majorId),
    ]);

    const fields: Record<string, string> = {};
    if (!university) fields.universityId = 'Trường học không tồn tại trong danh mục.';
    if (!major) fields.majorId = 'Ngành học không tồn tại trong danh mục.';
    if (Object.keys(fields).length > 0) {
      throw new ApiError(422, 'Dữ liệu học vấn không hợp lệ.', fields);
    }
  }

  static async create(userId: number, input: Record<string, unknown>): Promise<EducationDto> {
    const { values, errors } = validateEducationInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu học vấn không hợp lệ.', errors);
    }

    await EducationService.assertCatalogValues(values.universityId, values.majorId);

    if (values.isCurrent) {
      await StudentEducationRepository.clearCurrent(userId);
    }

    const created = await StudentEducationRepository.create({ studentId: userId, ...values });
    const full = await EducationService.findOwned(userId, created.id);
    return toEducationDto(full);
  }

  static async update(
    userId: number,
    id: number,
    input: Record<string, unknown>,
  ): Promise<EducationDto> {
    await EducationService.findOwned(userId, id);

    const { values, errors } = validateEducationInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu học vấn không hợp lệ.', errors);
    }

    await EducationService.assertCatalogValues(values.universityId, values.majorId);

    if (values.isCurrent) {
      await StudentEducationRepository.clearCurrent(userId, id);
    }

    await StudentEducationRepository.update(id, values);
    const full = await EducationService.findOwned(userId, id);
    return toEducationDto(full);
  }

  static async remove(userId: number, id: number): Promise<void> {
    await EducationService.findOwned(userId, id);
    await StudentEducationRepository.deleteById(id);
  }
}
