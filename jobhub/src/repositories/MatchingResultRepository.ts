import { MatchingResult } from '@/models';

/**
 * Repository cho bảng `matching_results` (T11.2).
 * Ràng buộc UNIQUE `(student_id, job_id, config_id)` ⇒ dùng `upsert` để chống trùng bản ghi.
 */

export interface UpsertMatchingResultInput {
  studentId: number;
  jobId: number;
  configId: number;
  totalScore: number;
  skillScore: number;
  majorScore: number;
  levelScore: number;
  workModeScore: number;
  locationScore: number;
  portfolioScore: number;
  explanation: object | null;
  calculatedAt: Date;
}

/** Chuyển điểm số sang chuỗi để khớp kiểu DECIMAL(5,2) của Sequelize. */
function toScore(value: number): string {
  return value.toFixed(2);
}

export class MatchingResultRepository {
  /**
   * Ghi mới hoặc cập nhật kết quả cho một cặp (student, job, config).
   * Trả về `created = true` nếu là bản ghi mới, `false` nếu cập nhật bản ghi cũ.
   */
  static async upsert(input: UpsertMatchingResultInput): Promise<{ created: boolean }> {
    // MySQL dùng ON DUPLICATE KEY UPDATE; `created` có thể là null khi cập nhật.
    const [, created] = await MatchingResult.upsert(
      {
        studentId: input.studentId,
        jobId: input.jobId,
        configId: input.configId,
        totalScore: toScore(input.totalScore),
        skillScore: toScore(input.skillScore),
        majorScore: toScore(input.majorScore),
        levelScore: toScore(input.levelScore),
        workModeScore: toScore(input.workModeScore),
        locationScore: toScore(input.locationScore),
        portfolioScore: toScore(input.portfolioScore),
        explanation: input.explanation,
        calculatedAt: input.calculatedAt,
      },
      { conflictFields: ['studentId', 'jobId', 'configId'] },
    );
    return { created: created === true };
  }

  static findByPair(
    studentId: number,
    jobId: number,
    configId: number,
  ): Promise<MatchingResult | null> {
    return MatchingResult.findOne({ where: { studentId, jobId, configId } });
  }

  static listByJob(jobId: number, configId: number): Promise<MatchingResult[]> {
    return MatchingResult.findAll({ where: { jobId, configId } });
  }

  static listByStudent(studentId: number, configId: number): Promise<MatchingResult[]> {
    return MatchingResult.findAll({ where: { studentId, configId } });
  }

  /** Xóa kết quả cũ theo cặp khi tin/hồ sơ không còn hợp lệ (vd. tin bị đóng). */
  static async deleteByPair(studentId: number, jobId: number): Promise<void> {
    await MatchingResult.destroy({ where: { studentId, jobId } });
  }
}
