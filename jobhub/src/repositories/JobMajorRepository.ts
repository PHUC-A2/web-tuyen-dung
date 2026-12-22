import type { Transaction } from 'sequelize';
import { JobMajor } from '@/models';
import type { JobMajorRelevance } from '@/types/enums';

/**
 * Repository cho bảng `job_majors` (T08.1) — ngành học phù hợp với tin tuyển dụng.
 * Khóa chính tổ hợp `(job_id, major_id)`; khi cập nhật tin sẽ thay thế toàn bộ.
 */

export interface JobMajorInput {
  majorId: number;
  relevance: JobMajorRelevance;
}

export class JobMajorRepository {
  /** Thay thế toàn bộ ngành học phù hợp của một tin (xóa cũ + chèn mới) trong cùng transaction. */
  static async replaceForJob(
    jobId: number,
    items: JobMajorInput[],
    transaction?: Transaction,
  ): Promise<void> {
    await JobMajor.destroy({ where: { jobId }, transaction });
    if (items.length === 0) return;
    await JobMajor.bulkCreate(
      items.map((item) => ({
        jobId,
        majorId: item.majorId,
        relevance: item.relevance,
      })),
      { transaction },
    );
  }

  static listByJobId(jobId: number): Promise<JobMajor[]> {
    return JobMajor.findAll({ where: { jobId } });
  }
}
