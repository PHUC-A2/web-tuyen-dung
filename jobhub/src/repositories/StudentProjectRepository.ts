import { ProjectSkill, Skill, StudentProject } from '@/models';
import type { Transaction } from 'sequelize';

/**
 * Repository cho bảng `student_projects` + `project_skills` (T05.3).
 */

export interface CreateStudentProjectInput {
  studentId: number;
  name: string;
  description: string | null;
  role: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  imageUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  isFeatured: boolean;
}

export type UpdateStudentProjectInput = Omit<CreateStudentProjectInput, 'studentId'>;

const SKILL_INCLUDE = [
  {
    model: Skill,
    as: 'skills',
    attributes: ['id', 'name', 'category'],
    through: { attributes: [] },
  },
];

export class StudentProjectRepository {
  static listByStudent(studentId: number): Promise<StudentProject[]> {
    return StudentProject.findAll({
      where: { studentId },
      include: SKILL_INCLUDE,
      order: [
        ['isFeatured', 'DESC'],
        ['startDate', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  static findById(id: number): Promise<StudentProject | null> {
    return StudentProject.findByPk(id, { include: SKILL_INCLUDE });
  }

  static create(
    input: CreateStudentProjectInput,
    transaction?: Transaction,
  ): Promise<StudentProject> {
    return StudentProject.create(input, { transaction });
  }

  static async update(id: number, input: UpdateStudentProjectInput): Promise<void> {
    await StudentProject.update(input, { where: { id } });
  }

  /** Gán lại toàn bộ kỹ năng của dự án (nhiều-nhiều qua `project_skills`). */
  static async setSkills(projectId: number, skillIds: number[]): Promise<void> {
    await ProjectSkill.destroy({ where: { projectId } });
    if (skillIds.length > 0) {
      await ProjectSkill.bulkCreate(skillIds.map((skillId) => ({ projectId, skillId })));
    }
  }

  static async deleteById(id: number): Promise<void> {
    await StudentProject.destroy({ where: { id } });
  }
}
