import type {
  JobLevel,
  JobMajorRelevance,
  JobSkillRequirement,
  Proficiency,
  WorkMode,
} from '@/types/enums';
import type {
  MatchingExplanationDto,
  MatchingLevel,
  MatchingThresholdsDto,
  MatchingWeightsDto,
} from '@/types/matching';

/**
 * Lõi Matching (T11.1 — UC11/UC12): công thức `Score = Σ(Weight_i × CriteriaScore_i)`
 * với 6 tiêu chí, chuẩn hóa thang điểm 0–100.
 *
 * Nguyên tắc xử lý thiếu dữ liệu:
 * - Tin KHÔNG ràng buộc một tiêu chí → điểm tiêu chí = 100 (không bị trừ điểm).
 * - Sinh viên THIẾU dữ liệu cho tiêu chí bắt buộc → điểm tiêu chí = 50 (trung tính).
 *
 * Điểm phản ánh mức tương đồng, không phải xác suất trúng tuyển.
 */

export interface JobSkillRequirementInput {
  skillId: number;
  skillName: string;
  requirementType: JobSkillRequirement;
  minProficiency: Proficiency | null;
}

export interface JobMajorRequirementInput {
  majorId: number;
  relevance: JobMajorRelevance;
}

/** Đầu vào phía tin tuyển dụng cho công thức tính điểm. */
export interface JobMatchingInput {
  jobId: number;
  jobLevel: JobLevel;
  workMode: WorkMode;
  province: string | null;
  skills: JobSkillRequirementInput[];
  majors: JobMajorRequirementInput[];
}

export interface StudentSkillInput {
  skillId: number;
  skillName: string;
  proficiency: Proficiency;
}

export interface StudentProjectInput {
  id: number;
  isFeatured: boolean;
  skillIds: number[];
}

/** Đầu vào phía hồ sơ sinh viên cho công thức tính điểm. */
export interface StudentMatchingInput {
  studentId: number;
  province: string | null;
  /** Ngành học của học vấn đang theo học (nếu có). */
  currentMajorId: number | null;
  /** Tất cả ngành học sinh viên từng theo học. */
  majorIds: number[];
  studyYear: number | null;
  hasEducation: boolean;
  skills: StudentSkillInput[];
  workModes: WorkMode[];
  projects: StudentProjectInput[];
}

/** Kết quả chi tiết một lần đánh giá (đủ 6 điểm thành phần + giải thích). */
export interface MatchingEvaluation {
  totalScore: number;
  skillScore: number;
  majorScore: number;
  levelScore: number;
  workModeScore: number;
  locationScore: number;
  portfolioScore: number;
  level: MatchingLevel;
  explanation: MatchingExplanationDto;
}

const PROFICIENCY_RANK: Record<Proficiency, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
  EXPERT: 4,
};

const LEVEL_RANK: Record<JobLevel, number> = {
  INTERN: 1,
  FRESHER: 2,
  JUNIOR: 3,
  MIDDLE: 4,
  SENIOR: 5,
};

const LEVEL_LABEL: Record<JobLevel, string> = {
  INTERN: 'Thực tập sinh',
  FRESHER: 'Mới tốt nghiệp',
  JUNIOR: 'Nhân viên',
  MIDDLE: 'Chuyên viên',
  SENIOR: 'Chuyên gia',
};

const WORK_MODE_LABEL: Record<WorkMode, string> = {
  ONSITE: 'tại văn phòng',
  REMOTE: 'làm việc từ xa',
  HYBRID: 'kết hợp',
};

const MAJOR_RELEVANCE_SCORE: Record<JobMajorRelevance, number> = {
  REQUIRED: 100,
  PREFERRED: 80,
  RELATED: 60,
};

const MAJOR_RELEVANCE_LABEL: Record<JobMajorRelevance, string> = {
  REQUIRED: 'bắt buộc',
  PREFERRED: 'ưu tiên',
  RELATED: 'liên quan',
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Suy ra cấp bậc dự kiến của sinh viên từ dữ liệu học vấn (dùng cho tiêu chí Cấp bậc). */
export function inferStudentLevel(studyYear: number | null, hasEducation: boolean): JobLevel | null {
  if (studyYear === null) {
    return hasEducation ? 'JUNIOR' : null;
  }
  if (studyYear <= 2) return 'INTERN';
  if (studyYear <= 4) return 'FRESHER';
  return 'JUNIOR';
}

/** Phân loại mức phù hợp theo ngưỡng cấu hình. */
export function classifyMatch(totalScore: number, thresholds: MatchingThresholdsDto): MatchingLevel {
  if (totalScore >= thresholds.veryHigh) return 'VERY_HIGH';
  if (totalScore >= thresholds.good) return 'GOOD';
  if (totalScore >= thresholds.fair) return 'FAIR';
  return 'LOW';
}

/** Tiêu chí 1 — Kỹ năng (REQUIRED = 1.0, PREFERRED = 0.5). */
function scoreSkills(
  job: JobMatchingInput,
  student: StudentMatchingInput,
): { score: number; detail: MatchingExplanationDto['skills'] } {
  if (job.skills.length === 0) {
    return {
      score: 100,
      detail: { score: 100, reason: 'Tin không yêu cầu kỹ năng cụ thể.', matched: [], missing: [] },
    };
  }

  let totalWeight = 0;
  let matchedWeight = 0;
  const matched: string[] = [];
  const missing: string[] = [];

  for (const requirement of job.skills) {
    const weight = requirement.requirementType === 'REQUIRED' ? 1 : 0.5;
    totalWeight += weight;
    const owned = student.skills.find((skill) => skill.skillId === requirement.skillId);
    const satisfied =
      owned !== undefined &&
      (requirement.minProficiency === null ||
        PROFICIENCY_RANK[owned.proficiency] >= PROFICIENCY_RANK[requirement.minProficiency]);
    if (satisfied) {
      matchedWeight += weight;
      matched.push(requirement.skillName);
    } else {
      missing.push(requirement.skillName);
    }
  }

  const score = totalWeight > 0 ? round2((matchedWeight / totalWeight) * 100) : 100;
  return {
    score,
    detail: {
      score,
      reason: `Đáp ứng ${matched.length}/${job.skills.length} kỹ năng yêu cầu của tin.`,
      matched,
      missing,
    },
  };
}

/** Tiêu chí 2 — Ngành học. */
function scoreMajor(
  job: JobMatchingInput,
  student: StudentMatchingInput,
): { score: number; detail: MatchingExplanationDto['major'] } {
  if (job.majors.length === 0) {
    return { score: 100, detail: { score: 100, reason: 'Tin không yêu cầu ngành học cụ thể.' } };
  }

  let best = 0;
  let bestRelevance: JobMajorRelevance | null = null;
  for (const requirement of job.majors) {
    if (student.majorIds.includes(requirement.majorId)) {
      const value = MAJOR_RELEVANCE_SCORE[requirement.relevance];
      if (value > best) {
        best = value;
        bestRelevance = requirement.relevance;
      }
    }
  }

  if (bestRelevance) {
    return {
      score: best,
      detail: {
        score: best,
        reason: `Ngành học phù hợp (mức ${MAJOR_RELEVANCE_LABEL[bestRelevance]}).`,
      },
    };
  }
  if (student.majorIds.length === 0) {
    return { score: 50, detail: { score: 50, reason: 'Chưa cập nhật thông tin ngành học.' } };
  }
  return {
    score: 30,
    detail: { score: 30, reason: 'Ngành học chưa nằm trong danh sách phù hợp của tin.' },
  };
}

/** Tiêu chí 3 — Cấp bậc. */
function scoreLevel(
  job: JobMatchingInput,
  student: StudentMatchingInput,
): { score: number; detail: MatchingExplanationDto['level'] } {
  const studentLevel = inferStudentLevel(student.studyYear, student.hasEducation);
  if (!studentLevel) {
    return {
      score: 50,
      detail: { score: 50, reason: 'Chưa đủ dữ liệu học vấn để đối chiếu cấp bậc.' },
    };
  }

  const diff = Math.abs(LEVEL_RANK[studentLevel] - LEVEL_RANK[job.jobLevel]);
  const score = diff === 0 ? 100 : diff === 1 ? 70 : diff === 2 ? 40 : 20;
  const reason =
    diff === 0
      ? `Phù hợp cấp bậc ${LEVEL_LABEL[job.jobLevel]}.`
      : `Cấp bậc dự kiến ${LEVEL_LABEL[studentLevel]} so với yêu cầu ${LEVEL_LABEL[job.jobLevel]}.`;

  return { score, detail: { score, reason } };
}

/** Tiêu chí 4 — Hình thức làm việc. */
function scoreWorkMode(
  job: JobMatchingInput,
  student: StudentMatchingInput,
): { score: number; detail: MatchingExplanationDto['workMode'] } {
  if (student.workModes.length === 0) {
    return {
      score: 50,
      detail: { score: 50, reason: 'Sinh viên chưa chọn hình thức làm việc mong muốn.' },
    };
  }
  if (student.workModes.includes(job.workMode)) {
    return {
      score: 100,
      detail: { score: 100, reason: `Phù hợp hình thức ${WORK_MODE_LABEL[job.workMode]}.` },
    };
  }
  return {
    score: 30,
    detail: {
      score: 30,
      reason: `Hình thức ${WORK_MODE_LABEL[job.workMode]} chưa nằm trong mong muốn của sinh viên.`,
    },
  };
}

/** Tiêu chí 5 — Địa điểm. */
function scoreLocation(
  job: JobMatchingInput,
  student: StudentMatchingInput,
): { score: number; detail: MatchingExplanationDto['location'] } {
  if (job.workMode === 'REMOTE') {
    return {
      score: 100,
      detail: { score: 100, reason: 'Công việc làm từ xa, không phụ thuộc địa điểm.' },
    };
  }
  if (!job.province) {
    return { score: 100, detail: { score: 100, reason: 'Tin không giới hạn địa điểm cụ thể.' } };
  }
  if (!student.province) {
    return { score: 50, detail: { score: 50, reason: 'Sinh viên chưa cập nhật địa điểm.' } };
  }
  if (job.province === student.province) {
    return { score: 100, detail: { score: 100, reason: `Cùng địa điểm (${job.province}).` } };
  }
  return {
    score: 40,
    detail: { score: 40, reason: `Khác địa điểm (tin tại ${job.province}).` },
  };
}

/** Tiêu chí 6 — Portfolio / dự án. */
function scorePortfolio(
  job: JobMatchingInput,
  student: StudentMatchingInput,
): { score: number; detail: MatchingExplanationDto['portfolio'] } {
  const projects = student.projects;
  if (projects.length === 0) {
    return { score: 0, detail: { score: 0, reason: 'Chưa có dự án/portfolio.' } };
  }

  const jobSkillIds = job.skills.map((skill) => skill.skillId);
  const projectSkillIds = new Set(projects.flatMap((project) => project.skillIds));
  let relevance: number;
  if (jobSkillIds.length > 0) {
    const overlap = jobSkillIds.filter((id) => projectSkillIds.has(id)).length;
    relevance = overlap / jobSkillIds.length;
  } else {
    relevance = projects.some((project) => project.skillIds.length > 0) ? 1 : 0.5;
  }

  const featuredBonus = projects.some((project) => project.isFeatured) ? 10 : 0;
  const score = clamp(round2(50 + relevance * 40 + featuredBonus), 0, 100);
  const reason =
    relevance > 0
      ? `Có ${projects.length} dự án, trong đó có dự án liên quan kỹ năng của tin.`
      : `Có ${projects.length} dự án nhưng ít liên quan kỹ năng yêu cầu của tin.`;

  return { score, detail: { score, reason } };
}

/**
 * Đánh giá một cặp sinh viên – tin tuyển dụng (BR07).
 * `totalScore = Σ(weight_i × criteriaScore_i) / 100` (weight tổng = 100, điểm tiêu chí 0–100).
 */
export function evaluateMatch(
  job: JobMatchingInput,
  student: StudentMatchingInput,
  weights: MatchingWeightsDto,
  thresholds: MatchingThresholdsDto,
): MatchingEvaluation {
  const skills = scoreSkills(job, student);
  const major = scoreMajor(job, student);
  const level = scoreLevel(job, student);
  const workMode = scoreWorkMode(job, student);
  const location = scoreLocation(job, student);
  const portfolio = scorePortfolio(job, student);

  const totalScore = round2(
    (weights.skill * skills.score +
      weights.major * major.score +
      weights.level * level.score +
      weights.workMode * workMode.score +
      weights.location * location.score +
      weights.portfolio * portfolio.score) /
      100,
  );

  return {
    totalScore,
    skillScore: skills.score,
    majorScore: major.score,
    levelScore: level.score,
    workModeScore: workMode.score,
    locationScore: location.score,
    portfolioScore: portfolio.score,
    level: classifyMatch(totalScore, thresholds),
    explanation: {
      skills: skills.detail,
      major: major.detail,
      level: level.detail,
      workMode: workMode.detail,
      location: location.detail,
      portfolio: portfolio.detail,
    },
  };
}
