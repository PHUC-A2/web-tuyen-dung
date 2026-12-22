import { ApiError } from '@/lib/http';
import { hasErrors, validateWorkModeInput, validateWorkPreferenceInput } from '@/lib/validation';
import { StudentWorkPreferenceRepository } from '@/repositories';
import type { WorkPreferenceDto } from '@/types/profile';
import type { WorkMode } from '@/types/enums';

/**
 * Nghiệp vụ hình thức làm việc mong muốn (T05.4 / UC04):
 * CRUD `student_work_preferences` — nhiều lựa chọn ONSITE/REMOTE/HYBRID, không trùng.
 * BR02: chỉ chủ hồ sơ được thao tác.
 */
export class WorkPreferenceService {
  static async list(userId: number): Promise<WorkPreferenceDto[]> {
    const records = await StudentWorkPreferenceRepository.listByStudent(userId);
    return records.map((record) => ({ workMode: record.workMode as WorkMode }));
  }

  /** Thay thế toàn bộ danh sách hình thức làm việc (PUT). */
  static async replaceAll(userId: number, input: Record<string, unknown>): Promise<WorkPreferenceDto[]> {
    const { values, errors } = validateWorkPreferenceInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Hình thức làm việc không hợp lệ.', errors);
    }

    await StudentWorkPreferenceRepository.replaceAll(userId, values.workModes);
    return WorkPreferenceService.list(userId);
  }

  /** Thêm một hình thức làm việc (POST). */
  static async add(userId: number, input: Record<string, unknown>): Promise<WorkPreferenceDto[]> {
    const { values, errors } = validateWorkModeInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Hình thức làm việc không hợp lệ.', errors);
    }

    await StudentWorkPreferenceRepository.add(userId, values.workMode);
    return WorkPreferenceService.list(userId);
  }

  /** Bỏ một hình thức làm việc (DELETE). */
  static async remove(userId: number, input: Record<string, unknown>): Promise<WorkPreferenceDto[]> {
    const { values, errors } = validateWorkModeInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Hình thức làm việc không hợp lệ.', errors);
    }

    await StudentWorkPreferenceRepository.remove(userId, values.workMode);
    return WorkPreferenceService.list(userId);
  }
}
