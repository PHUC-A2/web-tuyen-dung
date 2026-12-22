import type { Transaction } from 'sequelize';
import { JobSkill } from '@/models';
import type { JobSkillRequirement, Proficiency } from '@/types/enums';

/**
 * Repository cho bảng `job_skills` (T08.1) — kỹ năng yêu cầu của tin tuyển dụng.
 * Khóa chính tổ hợp `(job_id, skill_id)`; khi cập nhật tin sẽ thay thế toàn bộ.
 */

export interface JobSkillInput {
  skillId: number;
  requirementType: JobSkillRequirement;
  minProficiency: Proficiency | null;
}

export class JobSkillRepository {
  /** Thay thế toàn bộ kỹ năng của một tin (xóa cũ + chèn mới) trong cùng transaction. */
  static async replaceForJob(
    jobId: number,
    items: JobSkillInput[],
    transaction?: Transaction,
  ): Promise<void> {
    await JobSkill.destroy({ where: { jobId }, transaction });
    if (items.length === 0) return;
    await JobSkill.bulkCreate(
      items.map((item) => ({
        jobId,
        skillId: item.skillId,
        requirementType: item.requirementType,
        minProficiency: item.minProficiency,
      })),
      { transaction },
    );
  }

  static listByJobId(jobId: number): Promise<JobSkill[]> {
    return JobSkill.findAll({ where: { jobId } });
  }
}
