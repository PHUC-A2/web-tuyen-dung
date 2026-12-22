import { ApiError } from '@/lib/http';
import { deleteUploadFile } from '@/lib/upload';
import { hasErrors, validateProjectInput } from '@/lib/validation';
import { CatalogRepository, StudentProjectRepository } from '@/repositories';
import { toProjectDto } from './profileMappers';
import type { StudentProject } from '@/models';
import type { ProjectDto } from '@/types/profile';

/**
 * Nghiệp vụ dự án & Portfolio (T05.3 / UC04):
 * CRUD `student_projects` kèm liên kết nhiều-nhiều `project_skills`.
 * BR02: chỉ chủ hồ sơ được thao tác.
 */
export class ProjectService {
  static async list(userId: number): Promise<ProjectDto[]> {
    const records = await StudentProjectRepository.listByStudent(userId);
    return records.map(toProjectDto);
  }

  private static async findOwned(userId: number, id: number): Promise<StudentProject> {
    const record = await StudentProjectRepository.findById(id);
    if (!record || record.studentId !== userId) {
      throw new ApiError(404, 'Không tìm thấy dự án.');
    }
    return record;
  }

  /** Mọi kỹ năng được gán phải tồn tại và đang hoạt động trong danh mục. */
  private static async assertSkillIds(skillIds: number[]): Promise<void> {
    if (skillIds.length === 0) return;

    const activeSkills = await CatalogRepository.listActiveByIds(skillIds);
    if (activeSkills.length !== skillIds.length) {
      throw new ApiError(422, 'Dữ liệu dự án không hợp lệ.', {
        skillIds: 'Một hoặc nhiều kỹ năng không tồn tại trong danh mục.',
      });
    }
  }

  static async create(userId: number, input: Record<string, unknown>): Promise<ProjectDto> {
    const { values, errors } = validateProjectInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu dự án không hợp lệ.', errors);
    }

    await ProjectService.assertSkillIds(values.skillIds);

    const { skillIds, ...projectValues } = values;
    const created = await StudentProjectRepository.create({ studentId: userId, ...projectValues });
    await StudentProjectRepository.setSkills(created.id, skillIds);

    const full = await ProjectService.findOwned(userId, created.id);
    return toProjectDto(full);
  }

  static async update(
    userId: number,
    id: number,
    input: Record<string, unknown>,
  ): Promise<ProjectDto> {
    const record = await ProjectService.findOwned(userId, id);

    const { values, errors } = validateProjectInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu dự án không hợp lệ.', errors);
    }

    await ProjectService.assertSkillIds(values.skillIds);

    const { skillIds, ...projectValues } = values;
    await StudentProjectRepository.update(id, projectValues);
    await StudentProjectRepository.setSkills(id, skillIds);

    // Xóa ảnh cũ trên đĩa khi bị thay thế/gỡ bỏ.
    if (record.imageUrl && record.imageUrl !== projectValues.imageUrl) {
      await deleteUploadFile(record.imageUrl);
    }

    const full = await ProjectService.findOwned(userId, id);
    return toProjectDto(full);
  }

  static async remove(userId: number, id: number): Promise<void> {
    const record = await ProjectService.findOwned(userId, id);
    await StudentProjectRepository.deleteById(id);
    // Xóa ảnh dự án trên đĩa (chỉ tác động tệp tải lên nội bộ).
    await deleteUploadFile(record.imageUrl);
  }
}
