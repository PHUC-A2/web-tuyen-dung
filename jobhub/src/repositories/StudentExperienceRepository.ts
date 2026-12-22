import { StudentExperience } from '@/models';
import type { Transaction } from 'sequelize';
import type { ExperienceEmploymentType } from '@/types/enums';

/**
 * Repository cho bảng `student_experiences` (T05.2).
 */

export interface CreateStudentExperienceInput {
  studentId: number;
  companyName: string;
  position: string;
  employmentType: ExperienceEmploymentType;
  description: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

export type UpdateStudentExperienceInput = Omit<CreateStudentExperienceInput, 'studentId'>;

export class StudentExperienceRepository {
  static listByStudent(studentId: number): Promise<StudentExperience[]> {
    return StudentExperience.findAll({
      where: { studentId },
      order: [
        ['isCurrent', 'DESC'],
        ['startDate', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  static findById(id: number): Promise<StudentExperience | null> {
    return StudentExperience.findByPk(id);
  }

  static create(
    input: CreateStudentExperienceInput,
    transaction?: Transaction,
  ): Promise<StudentExperience> {
    return StudentExperience.create(input, { transaction });
  }

  static async update(id: number, input: UpdateStudentExperienceInput): Promise<void> {
    await StudentExperience.update(input, { where: { id } });
  }

  static async deleteById(id: number): Promise<void> {
    await StudentExperience.destroy({ where: { id } });
  }
}
