import { Op, literal, type WhereOptions } from 'sequelize';
import { MatchingResult } from '@/models';

/**
 * Repository cho bảng `matching_results` (T11.2 — tính & lưu điểm; T12/T13 — đọc danh sách gợi ý).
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

/** Ngày hôm nay theo giờ địa phương (YYYY-MM-DD) để lọc tin còn hạn (BR04). */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Bọc giá trị thành chuỗi literal SQL an toàn (escape `'` và `\`). */
function sqlEscape(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

/** Bộ lọc & phân trang danh sách gợi ý (T12/T13) — chỉ đọc kết quả đã tính. */
export interface SuggestedResultQuery {
  configId: number;
  /** Cận dưới (`>=`) của điểm phù hợp; bỏ trống nếu không lọc theo mức. */
  scoreMin?: number;
  /** Cận trên (`<`) của điểm phù hợp; bỏ trống nếu không lọc theo mức. */
  scoreMax?: number;
  page: number;
  pageSize: number;
}

/** Điều kiện chung: đúng phiên bản cấu hình và khoảng điểm theo mức phù hợp. */
function toScoreConditions(query: SuggestedResultQuery): WhereOptions[] {
  const conditions: WhereOptions[] = [{ configId: query.configId }];
  if (query.scoreMin !== undefined) conditions.push({ totalScore: { [Op.gte]: query.scoreMin } });
  if (query.scoreMax !== undefined) conditions.push({ totalScore: { [Op.lt]: query.scoreMax } });
  return conditions;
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

  /**
   * T12 — kết quả của một sinh viên với các tin đang hoạt động (PUBLISHED còn hạn — BR04),
   * xếp theo điểm giảm dần kèm phân trang & lọc theo mức phù hợp.
   */
  static listSuggestedJobs(
    studentId: number,
    query: SuggestedResultQuery,
  ): Promise<{ rows: MatchingResult[]; count: number }> {
    const conditions = toScoreConditions(query);
    conditions.push({ studentId });
    // BR04 — chỉ giữ kết quả gắn với tin đang hiển thị và còn hạn ứng tuyển.
    // Doanh nghiệp bị khóa: loại khỏi gợi ý việc làm công khai cho sinh viên.
    conditions.push(
      literal(
        `EXISTS (SELECT 1 FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = \`MatchingResult\`.\`job_id\` AND j.status = 'PUBLISHED' AND j.deadline >= ${sqlEscape(todayIsoDate())} AND c.status = 'ACTIVE')`,
      ),
    );

    return MatchingResult.findAndCountAll({
      where: { [Op.and]: conditions },
      order: [
        ['totalScore', 'DESC'],
        ['id', 'ASC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    });
  }

  /**
   * T13 — kết quả của một tin với sinh viên đang hoạt động có hồ sơ trong phạm vi cho phép
   * hiển thị (BR09), xếp theo điểm giảm dần kèm phân trang & lọc theo mức phù hợp.
   */
  static listSuggestedCandidates(
    jobId: number,
    query: SuggestedResultQuery,
  ): Promise<{ rows: MatchingResult[]; count: number }> {
    const conditions = toScoreConditions(query);
    conditions.push({ jobId });
    // BR09 — chỉ hồ sơ PUBLIC/EMPLOYERS của sinh viên đang hoạt động.
    conditions.push(
      literal(
        `EXISTS (SELECT 1 FROM student_profiles sp JOIN users u ON u.id = sp.user_id WHERE sp.user_id = \`MatchingResult\`.\`student_id\` AND sp.profile_visibility IN ('PUBLIC','EMPLOYERS') AND u.status = 'ACTIVE' AND u.role = 'STUDENT')`,
      ),
    );

    return MatchingResult.findAndCountAll({
      where: { [Op.and]: conditions },
      order: [
        ['totalScore', 'DESC'],
        ['id', 'ASC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    });
  }

  /** Xóa kết quả cũ theo cặp khi tin/hồ sơ không còn hợp lệ (vd. tin bị đóng). */
  static async deleteByPair(studentId: number, jobId: number): Promise<void> {
    await MatchingResult.destroy({ where: { studentId, jobId } });
  }
}
