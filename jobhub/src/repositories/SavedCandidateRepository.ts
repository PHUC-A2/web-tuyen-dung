import { Op, type IncludeOptions, type Transaction, type WhereOptions } from 'sequelize';
import { SavedCandidate, User } from '@/models';
import type { SavedCandidateListQuery } from '@/types/savedCandidate';

/**
 * Repository cho bảng `saved_candidates` (T15.1 — UC16).
 * Ràng buộc UNIQUE (employer_user_id, student_id) ngăn lưu trùng; bỏ lưu là xóa bản ghi.
 */

const STUDENT_INCLUDE: IncludeOptions = {
  model: User,
  as: 'student',
  attributes: ['id', 'fullName', 'avatarUrl'],
};

export class SavedCandidateRepository {
  /** Kiểm tra đã lưu cặp (employer, student) — chống lưu trùng. */
  static findByEmployerAndStudent(
    employerUserId: number,
    studentId: number,
  ): Promise<SavedCandidate | null> {
    return SavedCandidate.findOne({
      where: { employerUserId, studentId },
      attributes: ['id'],
    });
  }

  static create(
    input: { employerUserId: number; studentId: number },
    transaction?: Transaction,
  ): Promise<SavedCandidate> {
    return SavedCandidate.create(input, { transaction });
  }

  /** Bỏ lưu: trả về số bản ghi đã xóa (0 nghĩa là chưa từng lưu). */
  static remove(employerUserId: number, studentId: number): Promise<number> {
    return SavedCandidate.destroy({ where: { employerUserId, studentId } });
  }

  /** T15.1 — danh sách hồ sơ đã lưu, lọc theo tên ứng viên & phân trang. */
  static async listByEmployer(
    employerUserId: number,
    query: SavedCandidateListQuery,
  ): Promise<{ rows: SavedCandidate[]; count: number }> {
    const where: WhereOptions = { employerUserId };
    const studentWhere = query.keyword ? { fullName: { [Op.like]: `%${query.keyword}%` } } : undefined;

    return SavedCandidate.findAndCountAll({
      where,
      include: [{ ...STUDENT_INCLUDE, where: studentWhere, required: Boolean(studentWhere) }],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  /** Tập id sinh viên đã lưu trong một danh sách id — phục vụ đánh dấu trên trang ứng viên. */
  static async listSavedStudentIds(employerUserId: number, studentIds: number[]): Promise<number[]> {
    if (studentIds.length === 0) return [];
    const rows = await SavedCandidate.findAll({
      where: { employerUserId, studentId: { [Op.in]: studentIds } },
      attributes: ['studentId'],
    });
    return rows.map((row) => row.studentId);
  }
}
