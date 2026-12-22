import type { Transaction } from 'sequelize';
import { Skill, StudentSkill } from '@/models';
import type { Proficiency } from '@/types/enums';

/**
 * Repository cho bảng `student_skills` (T05.1) — UNIQUE (student_id, skill_id).
 */

export interface CreateStudentSkillInput {
  studentId: number;
  skillId: number;
  proficiency: Proficiency;
  yearsExperience: number;
}

export type UpdateStudentSkillInput = Pick<CreateStudentSkillInput, 'proficiency' | 'yearsExperience'>;

const SKILL_INCLUDE = [{ model: Skill, as: 'skill', attributes: ['id', 'name', 'category'] }];

export class StudentSkillRepository {
  static listByStudent(studentId: number): Promise<StudentSkill[]> {
    return StudentSkill.findAll({
      where: { studentId },
      include: SKILL_INCLUDE,
      order: [['id', 'ASC']],
    });
  }

  static findById(id: number): Promise<StudentSkill | null> {
    return StudentSkill.findByPk(id, { include: SKILL_INCLUDE });
  }

  static findByStudentAndSkill(studentId: number, skillId: number): Promise<StudentSkill | null> {
    return StudentSkill.findOne({ where: { studentId, skillId } });
  }

  static create(input: CreateStudentSkillInput, transaction?: Transaction): Promise<StudentSkill> {
    return StudentSkill.create(
      {
        studentId: input.studentId,
        skillId: input.skillId,
        proficiency: input.proficiency,
        yearsExperience: input.yearsExperience.toFixed(1),
      },
      { transaction },
    );
  }

  static async update(id: number, input: UpdateStudentSkillInput): Promise<void> {
    await StudentSkill.update(
      {
        proficiency: input.proficiency,
        yearsExperience: input.yearsExperience.toFixed(1),
      },
      { where: { id } },
    );
  }

  static async deleteById(id: number): Promise<void> {
    await StudentSkill.destroy({ where: { id } });
  }
}
