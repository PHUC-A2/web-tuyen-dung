import { StudentWorkPreference } from '@/models';
import type { WorkMode } from '@/types/enums';

/**
 * Repository cho bảng `student_work_preferences` (T05.4) — khóa chính tổ hợp
 * `(student_id, work_mode)`, cho phép nhiều hình thức làm việc.
 */
export class StudentWorkPreferenceRepository {
  static listByStudent(studentId: number): Promise<StudentWorkPreference[]> {
    return StudentWorkPreference.findAll({
      where: { studentId },
      order: [['workMode', 'ASC']],
    });
  }

  /** Thay thế toàn bộ lựa chọn hiện có bằng danh sách mới. */
  static async replaceAll(studentId: number, workModes: WorkMode[]): Promise<void> {
    await StudentWorkPreference.destroy({ where: { studentId } });
    if (workModes.length > 0) {
      await StudentWorkPreference.bulkCreate(workModes.map((workMode) => ({ studentId, workMode })));
    }
  }

  /** Thêm một hình thức; bỏ qua nếu đã tồn tại để tránh lỗi trùng khóa chính. */
  static async add(studentId: number, workMode: WorkMode): Promise<void> {
    const existing = await StudentWorkPreference.findOne({ where: { studentId, workMode } });
    if (!existing) {
      await StudentWorkPreference.create({ studentId, workMode });
    }
  }

  static async remove(studentId: number, workMode: WorkMode): Promise<void> {
    await StudentWorkPreference.destroy({ where: { studentId, workMode } });
  }
}
