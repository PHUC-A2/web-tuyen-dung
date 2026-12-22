import { ApiError } from '@/lib/http';
import {
  hasErrors,
  validateMatchingConfigInput,
  validateMatchingRecalculateInput,
  type MatchingCandidateSuggestionValues,
  type MatchingRecalculateValues,
} from '@/lib/validation';
import { sequelize } from '@/lib/database';
import type {
  Job,
  JobMajor,
  JobSkill,
  MatchingConfiguration,
  Skill,
  StudentEducation,
  StudentProfile,
  StudentProject,
  StudentSkill,
  StudentWorkPreference,
  User,
} from '@/models';
import {
  AuditLogRepository,
  CandidateRepository,
  JobRepository,
  MatchingConfigurationRepository,
  MatchingRepository,
  MatchingResultRepository,
} from '@/repositories';
import type { RequestContext } from '@/types/auth';
import type {
  MatchingCandidateSuggestionDto,
  MatchingCandidateSuggestionListDto,
  MatchingConfigDto,
  MatchingExplanationDto,
  MatchingJobSuggestionDto,
  MatchingJobSuggestionListDto,
  MatchingLevel,
  MatchingRecalculateResultDto,
  MatchingSuggestionQuery,
  MatchingThresholdsDto,
  MatchingWeightsDto,
} from '@/types/matching';
import { toCandidateListItemDto, type CandidateUser } from './CandidateService';
import { JobService } from './JobService';
import { toJobListItemDto, type JobWithRelations as JobCardWithRelations } from './jobMappers';
import {
  classifyMatch,
  evaluateMatch,
  type JobMatchingInput,
  type StudentMatchingInput,
} from './MatchingEngine';

/**
 * Nghiệp vụ Matching (T11 — UC11/UC12 phần lõi; T12/T13 — danh sách gợi ý):
 * - T11.1: tính điểm theo công thức 6 tiêu chí dùng cấu hình đang áp dụng (`MatchingEngine`).
 * - T11.2: lưu `matching_results` + `explanation` (BR08), tính theo từng cặp sinh viên – tin (BR07),
 *   lưu phiên bản cấu hình (rule 11) và tính lại khi hồ sơ/tin thay đổi (BR14).
 * - T12: đọc gợi ý việc làm cho sinh viên (chỉ tin PUBLISHED còn hạn — BR04).
 * - T13: đọc gợi ý ứng viên cho tin (chỉ chủ tin — BR03; hồ sơ trong phạm vi — BR09).
 *
 * Điểm Matching phản ánh mức tương đồng, KHÔNG phải xác suất trúng tuyển.
 */

/** Số cặp xử lý song song mỗi lô (batch/queue đơn giản cho tính hàng loạt). */
const BATCH_SIZE = 25;

type JobSkillRow = JobSkill & { skill?: Skill | null };
type JobWithRelations = Job & { jobSkills?: JobSkillRow[]; jobMajors?: JobMajor[] };
type StudentSkillRow = StudentSkill & { skill?: Skill | null };
type StudentWithRelations = User & {
  studentProfile?: StudentProfile | null;
  educations?: StudentEducation[];
  studentSkills?: StudentSkillRow[];
  workPreferences?: StudentWorkPreference[];
  projects?: (StudentProject & { skills?: Skill[] })[];
};

/** Chuyển giá trị DECIMAL (chuỗi) sang số. */
function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toWeights(config: MatchingConfiguration): MatchingWeightsDto {
  return {
    skill: toNumber(config.skillWeight),
    major: toNumber(config.majorWeight),
    level: toNumber(config.levelWeight),
    workMode: toNumber(config.workModeWeight),
    location: toNumber(config.locationWeight),
    portfolio: toNumber(config.portfolioWeight),
  };
}

function toThresholds(config: MatchingConfiguration): MatchingThresholdsDto {
  return {
    veryHigh: toNumber(config.thresholdVeryHigh),
    good: toNumber(config.thresholdGood),
    fair: toNumber(config.thresholdFair),
  };
}

function toConfigDto(config: MatchingConfiguration): MatchingConfigDto {
  return {
    id: config.id,
    version: config.version,
    weights: toWeights(config),
    thresholds: toThresholds(config),
    isActive: config.isActive,
    createdAt: config.createdAt ? config.createdAt.toISOString() : null,
  };
}

/** Khoảng điểm theo mức phù hợp (suy ra từ ngưỡng) để lọc danh sách gợi ý T12/T13. */
function toScoreRange(
  level: MatchingLevel | undefined,
  thresholds: MatchingThresholdsDto,
): { scoreMin?: number; scoreMax?: number } {
  switch (level) {
    case 'VERY_HIGH':
      return { scoreMin: thresholds.veryHigh };
    case 'GOOD':
      return { scoreMin: thresholds.good, scoreMax: thresholds.veryHigh };
    case 'FAIR':
      return { scoreMin: thresholds.fair, scoreMax: thresholds.good };
    case 'LOW':
      return { scoreMax: thresholds.fair };
    default:
      return {};
  }
}

/** Rút yêu cầu của một tin tuyển dụng thành đầu vào cho công thức Matching. */
function toJobInput(job: JobWithRelations): JobMatchingInput {
  return {
    jobId: job.id,
    jobLevel: job.jobLevel,
    workMode: job.workMode,
    province: job.province,
    skills: (job.jobSkills ?? []).map((item) => ({
      skillId: item.skillId,
      skillName: item.skill?.name ?? '',
      requirementType: item.requirementType,
      minProficiency: item.minProficiency,
    })),
    majors: (job.jobMajors ?? []).map((item) => ({
      majorId: item.majorId,
      relevance: item.relevance,
    })),
  };
}

/** Rút dữ liệu hồ sơ của một sinh viên thành đầu vào cho công thức Matching. */
function toStudentInput(student: StudentWithRelations): StudentMatchingInput {
  const educations = student.educations ?? [];
  const currentEducation = educations.find((item) => item.isCurrent) ?? educations[0] ?? null;
  const majorIds = Array.from(new Set(educations.map((item) => item.majorId)));

  return {
    studentId: student.id,
    province: student.studentProfile?.province ?? null,
    currentMajorId: currentEducation?.majorId ?? null,
    majorIds,
    studyYear: currentEducation?.studyYear ?? null,
    hasEducation: educations.length > 0,
    skills: (student.studentSkills ?? []).map((item) => ({
      skillId: item.skillId,
      skillName: item.skill?.name ?? '',
      proficiency: item.proficiency,
    })),
    workModes: (student.workPreferences ?? []).map((item) => item.workMode),
    projects: (student.projects ?? []).map((project) => ({
      id: project.id,
      isFeatured: project.isFeatured,
      skillIds: (project.skills ?? []).map((skill) => skill.id),
    })),
  };
}

export class MatchingService {
  /** Cấu hình Matching đang áp dụng; ném lỗi hệ thống nếu chưa cấu hình. */
  private static async requireActiveConfig(): Promise<MatchingConfiguration> {
    const config = await MatchingConfigurationRepository.findActive();
    if (!config) {
      throw new ApiError(500, 'Hệ thống chưa có cấu hình Matching đang áp dụng.');
    }
    return config;
  }

  /** Ghi nhật ký tính lại Matching; lỗi nhật ký không làm hỏng luồng chính (BR13). */
  private static async writeAudit(
    userId: number,
    configId: number,
    summary: object,
    context: RequestContext,
  ): Promise<void> {
    try {
      await AuditLogRepository.create({
        userId,
        action: 'MATCHING_RECALCULATED',
        entityType: 'matching_configuration',
        entityId: configId,
        newValues: summary,
        ipAddress: context.ipAddress ?? null,
        userAgent: context.userAgent ?? null,
      });
    } catch (error) {
      console.error('[audit] Không ghi được audit log tính lại Matching:', error);
    }
  }

  /** T11.1/GET — đọc cấu hình Matching đang áp dụng (trọng số & ngưỡng). */
  static async getConfig(): Promise<MatchingConfigDto> {
    const config = await MatchingService.requireActiveConfig();
    return toConfigDto(config);
  }

  /**
   * T19.1 — lưu cấu hình Matching mới: kiểm tra tổng trọng số = 100 và ngưỡng giảm dần,
   * tạo một `version` mới rồi vô hiệu hóa toàn bộ cấu hình cũ (chỉ còn 1 bản active) và ghi audit.
   */
  static async saveConfig(
    adminId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<MatchingConfigDto> {
    const { values, errors } = validateMatchingConfigInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu cấu hình Matching không hợp lệ.', errors);
    }

    const version = (await MatchingConfigurationRepository.getMaxVersion()) + 1;

    const created = await sequelize.transaction(async (transaction) => {
      await MatchingConfigurationRepository.deactivateAll(transaction);
      return MatchingConfigurationRepository.create(
        {
          version,
          skillWeight: values.weights.skill,
          majorWeight: values.weights.major,
          levelWeight: values.weights.level,
          workModeWeight: values.weights.workMode,
          locationWeight: values.weights.location,
          portfolioWeight: values.weights.portfolio,
          thresholdVeryHigh: values.thresholds.veryHigh,
          thresholdGood: values.thresholds.good,
          thresholdFair: values.thresholds.fair,
          isActive: true,
          createdBy: adminId,
        },
        transaction,
      );
    });

    try {
      await AuditLogRepository.create({
        userId: adminId,
        action: 'MATCHING_CONFIG_UPDATED',
        entityType: 'matching_configuration',
        entityId: created.id,
        newValues: { version, weights: values.weights, thresholds: values.thresholds },
        ipAddress: context.ipAddress ?? null,
        userAgent: context.userAgent ?? null,
      });
    } catch (error) {
      console.error('[audit] Không ghi được audit log cấu hình Matching:', error);
    }

    return toConfigDto(created);
  }

  /** Nạp tin (đang hoạt động) theo phạm vi tính lại; ném lỗi 404/409 rõ ràng. */
  private static async resolveJob(values: MatchingRecalculateValues): Promise<JobWithRelations> {
    if (values.jobId === null) {
      throw new ApiError(422, 'Dữ liệu tính lại Matching không hợp lệ.', {
        jobId: 'Vui lòng chọn tin tuyển dụng.',
      });
    }
    const active = (await MatchingRepository.findActiveJob(values.jobId)) as JobWithRelations | null;
    if (active) return active;

    const existing = await MatchingRepository.findJob(values.jobId);
    if (!existing) {
      throw new ApiError(404, 'Không tìm thấy tin tuyển dụng để tính lại Matching.');
    }
    throw new ApiError(409, 'Tin tuyển dụng không ở trạng thái đang hoạt động để tính lại Matching.');
  }

  /** Nạp sinh viên theo phạm vi tính lại; ném lỗi 404/422 rõ ràng. */
  private static async resolveStudent(
    values: MatchingRecalculateValues,
  ): Promise<StudentWithRelations> {
    if (values.studentId === null) {
      throw new ApiError(422, 'Dữ liệu tính lại Matching không hợp lệ.', {
        studentId: 'Vui lòng chọn sinh viên.',
      });
    }
    const student = (await MatchingRepository.findStudent(values.studentId)) as StudentWithRelations | null;
    if (!student) {
      throw new ApiError(404, 'Không tìm thấy sinh viên để tính lại Matching.');
    }
    return student;
  }

  /** Xây danh sách cặp sinh viên – tin cần tính lại theo phạm vi yêu cầu (BR07). */
  private static async buildPairs(
    values: MatchingRecalculateValues,
  ): Promise<{ job: JobWithRelations; student: StudentWithRelations }[]> {
    switch (values.scope) {
      case 'PAIR': {
        const [job, student] = await Promise.all([
          MatchingService.resolveJob(values),
          MatchingService.resolveStudent(values),
        ]);
        return [{ job, student }];
      }
      case 'STUDENT': {
        const student = await MatchingService.resolveStudent(values);
        const jobs = (await MatchingRepository.listActiveJobs()) as JobWithRelations[];
        return jobs.map((job) => ({ job, student }));
      }
      case 'JOB': {
        const job = await MatchingService.resolveJob(values);
        const students = (await MatchingRepository.listStudents()) as StudentWithRelations[];
        return students.map((student) => ({ job, student }));
      }
      default: {
        const [jobs, students] = await Promise.all([
          MatchingRepository.listActiveJobs(),
          MatchingRepository.listStudents(),
        ]);
        const pairs: { job: JobWithRelations; student: StudentWithRelations }[] = [];
        for (const job of jobs as JobWithRelations[]) {
          for (const student of students as StudentWithRelations[]) {
            pairs.push({ job, student });
          }
        }
        return pairs;
      }
    }
  }

  /**
   * T11.2 — tính lại điểm Matching theo phạm vi và lưu vào `matching_results`.
   * Mỗi cặp sinh viên – tin được đánh giá độc lập; bản ghi bị trùng theo
   * UNIQUE (student_id, job_id, config_id) được cập nhật thay vì thêm mới.
   */
  static async recalculate(
    userId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<MatchingRecalculateResultDto> {
    const { values, errors } = validateMatchingRecalculateInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu tính lại Matching không hợp lệ.', errors);
    }

    const config = await MatchingService.requireActiveConfig();
    const weights = toWeights(config);
    const thresholds = toThresholds(config);

    const startedAt = Date.now();
    const pairs = await MatchingService.buildPairs(values);
    const calculatedAt = new Date();

    let created = 0;
    let updated = 0;

    for (let offset = 0; offset < pairs.length; offset += BATCH_SIZE) {
      const chunk = pairs.slice(offset, offset + BATCH_SIZE);
      const results = await Promise.all(
        chunk.map(async ({ job, student }) => {
          const evaluation = evaluateMatch(toJobInput(job), toStudentInput(student), weights, thresholds);
          return MatchingResultRepository.upsert({
            studentId: student.id,
            jobId: job.id,
            configId: config.id,
            totalScore: evaluation.totalScore,
            skillScore: evaluation.skillScore,
            majorScore: evaluation.majorScore,
            levelScore: evaluation.levelScore,
            workModeScore: evaluation.workModeScore,
            locationScore: evaluation.locationScore,
            portfolioScore: evaluation.portfolioScore,
            explanation: evaluation.explanation,
            calculatedAt,
          });
        }),
      );
      for (const result of results) {
        if (result.created) created += 1;
        else updated += 1;
      }
    }

    const summary = {
      scope: values.scope,
      configId: config.id,
      configVersion: config.version,
      pairs: pairs.length,
      created,
      updated,
    };
    await MatchingService.writeAudit(userId, config.id, summary, context);

    return {
      scope: values.scope,
      configId: config.id,
      configVersion: config.version,
      pairs: pairs.length,
      created,
      updated,
      durationMs: Date.now() - startedAt,
    };
  }

  /* ---------------------------------------------------------------------- */
  /* T12 — Gợi ý việc làm phù hợp cho sinh viên (UC11)                      */
  /* ---------------------------------------------------------------------- */

  /**
   * T12.1/T12.2 — danh sách việc làm gợi ý cho sinh viên từ kết quả Matching đã tính,
   * chỉ gồm tin PUBLISHED còn hạn (BR04), xếp theo điểm giảm dần kèm lý do phù hợp (BR08).
   */
  static async listSuggestedJobs(
    studentId: number,
    query: MatchingSuggestionQuery,
  ): Promise<MatchingJobSuggestionListDto> {
    const config = await MatchingService.requireActiveConfig();
    const thresholds = toThresholds(config);
    const { scoreMin, scoreMax } = toScoreRange(query.level, thresholds);

    const { rows, count } = await MatchingResultRepository.listSuggestedJobs(studentId, {
      configId: config.id,
      scoreMin,
      scoreMax,
      page: query.page,
      pageSize: query.pageSize,
    });

    const jobs = (await JobRepository.listWithRelationsByIds(
      rows.map((row) => row.jobId),
    )) as JobCardWithRelations[];
    const jobById = new Map(jobs.map((job) => [job.id, job]));

    const items: MatchingJobSuggestionDto[] = [];
    for (const row of rows) {
      const job = jobById.get(row.jobId);
      if (!job) continue;
      const score = toNumber(row.totalScore);
      items.push({
        job: toJobListItemDto(job),
        score,
        level: classifyMatch(score, thresholds),
        explanation: (row.explanation as MatchingExplanationDto | null) ?? null,
      });
    }

    return {
      items,
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
    };
  }

  /* ---------------------------------------------------------------------- */
  /* T13 — Gợi ý sinh viên phù hợp cho nhà tuyển dụng (UC12)                 */
  /* ---------------------------------------------------------------------- */

  /**
   * T13.1/T13.2 — danh sách ứng viên gợi ý cho một tin của nhà tuyển dụng hiện tại:
   * chỉ chủ tin xem được (BR03), chỉ tin đang hoạt động, chỉ hồ sơ trong phạm vi cho phép
   * (BR09), xếp theo điểm giảm dần kèm lý do phù hợp (BR08).
   */
  static async listSuggestedCandidates(
    userId: number,
    values: MatchingCandidateSuggestionValues,
  ): Promise<MatchingCandidateSuggestionListDto> {
    if (values.jobId === null) {
      throw new ApiError(422, 'Dữ liệu không hợp lệ.', {
        jobId: 'Vui lòng chọn tin tuyển dụng.',
      });
    }

    // BR03 — chỉ chủ tin xem được gợi ý ứng viên (404 nếu tin không thuộc quyền).
    const job = await JobService.getManaged(userId, values.jobId);
    if (job.status !== 'PUBLISHED' || job.isExpired) {
      throw new ApiError(409, 'Tin tuyển dụng không ở trạng thái đang hoạt động để gợi ý ứng viên.');
    }

    const config = await MatchingService.requireActiveConfig();
    const thresholds = toThresholds(config);
    const { scoreMin, scoreMax } = toScoreRange(values.level, thresholds);

    const { rows, count } = await MatchingResultRepository.listSuggestedCandidates(values.jobId, {
      configId: config.id,
      scoreMin,
      scoreMax,
      page: values.page,
      pageSize: values.pageSize,
    });

    const students = (await CandidateRepository.listWithRelationsByIds(
      rows.map((row) => row.studentId),
    )) as CandidateUser[];
    const studentById = new Map(students.map((student) => [student.id, student]));

    const items: MatchingCandidateSuggestionDto[] = [];
    for (const row of rows) {
      const student = studentById.get(row.studentId);
      if (!student) continue;
      const score = toNumber(row.totalScore);
      items.push({
        candidate: toCandidateListItemDto(student),
        score,
        level: classifyMatch(score, thresholds),
        explanation: (row.explanation as MatchingExplanationDto | null) ?? null,
      });
    }

    return {
      items,
      page: values.page,
      pageSize: values.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / values.pageSize)),
    };
  }
}
