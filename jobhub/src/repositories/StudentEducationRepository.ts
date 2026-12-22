import { Op, type Transaction } from 'sequelize';
import { Major, StudentEducation, University } from '@/models';

/**
 * Repository cho bảng `student_educations` (T04.2).
 */

export interface CreateStudentEducationInput {
  studentId: number;
  universityId: number;
  majorId: number;
  degree: string | null;
  studyYear: number | null;
  startYear: number;
  endYear: number | null;
  isCurrent: boolean;
  description: string | null;
}

export type UpdateStudentEducationInput = Omit<CreateStudentEducationInput, 'studentId'>;

/** Kèm tên trường/ngành để hiển thị và dùng cho Matching. */
const LIST_INCLUDE = [
  { model: University, as: 'university', attributes: ['id', 'name'] },
  { model: Major, as: 'major', attributes: ['id', 'name'] },
];

export class StudentEducationRepository {
  static listByStudent(studentId: number): Promise<StudentEducation[]> {
    return StudentEducation.findAll({
      where: { studentId },
      include: LIST_INCLUDE,
      order: [
        ['isCurrent', 'DESC'],
        ['startYear', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  static findById(id: number): Promise<StudentEducation | null> {
    return StudentEducation.findByPk(id, { include: LIST_INCLUDE });
  }

  static create(input: CreateStudentEducationInput, transaction?: Transaction): Promise<StudentEducation> {
    return StudentEducation.create(input, { transaction });
  }

  static async update(id: number, input: UpdateStudentEducationInput): Promise<void> {
    await StudentEducation.update(input, { where: { id } });
  }

  static async deleteById(id: number): Promise<void> {
    await StudentEducation.destroy({ where: { id } });
  }

  /** Chỉ cho phép một mục học vấn được đánh dấu "đang theo học". */
  static async clearCurrent(
    studentId: number,
    exceptId?: number,
    transaction?: Transaction,
  ): Promise<void> {
    await StudentEducation.update(
      { isCurrent: false },
      {
        where: {
          studentId,
          isCurrent: true,
          ...(exceptId ? { id: { [Op.ne]: exceptId } } : {}),
        },
        transaction,
      },
    );
  }
}
