import { Op, type IncludeOptions } from 'sequelize';
import {
  Job,
  JobMajor,
  JobSkill,
  Major,
  Skill,
  StudentEducation,
  StudentProfile,
  StudentProject,
  StudentSkill,
  StudentWorkPreference,
  User,
} from '@/models';

/**
 * Repository phục vụ lõi Matching (T11): nạp dữ liệu đầu vào cho công thức tính điểm
 * theo từng cặp sinh viên – tin tuyển dụng (BR07).
 */

/** Ngày hôm nay theo giờ địa phương (YYYY-MM-DD) để lọc tin còn hạn (BR04). */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

const JOB_INCLUDE: IncludeOptions[] = [
  {
    model: JobSkill,
    as: 'jobSkills',
    attributes: ['skillId', 'requirementType', 'minProficiency'],
    include: [{ model: Skill, as: 'skill', attributes: ['id', 'name'] }],
  },
  { model: JobMajor, as: 'jobMajors', attributes: ['majorId', 'relevance'] },
];

const STUDENT_INCLUDE: IncludeOptions[] = [
  {
    model: StudentProfile,
    as: 'studentProfile',
    attributes: ['userId', 'province', 'profileVisibility'],
  },
  {
    model: StudentEducation,
    as: 'educations',
    attributes: ['id', 'majorId', 'studyYear', 'isCurrent'],
    include: [{ model: Major, as: 'major', attributes: ['id', 'name'] }],
  },
  {
    model: StudentSkill,
    as: 'studentSkills',
    attributes: ['skillId', 'proficiency'],
    include: [{ model: Skill, as: 'skill', attributes: ['id', 'name'] }],
  },
  {
    model: StudentWorkPreference,
    as: 'workPreferences',
    attributes: ['workMode'],
  },
  {
    model: StudentProject,
    as: 'projects',
    attributes: ['id', 'isFeatured'],
    include: [{ model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } }],
  },
];

export class MatchingRepository {
  /** Tin đang hoạt động (PUBLISHED còn hạn) kèm yêu cầu kỹ năng/ngành để tính điểm. */
  static listActiveJobs(): Promise<Job[]> {
    return Job.findAll({
      where: { status: 'PUBLISHED', deadline: { [Op.gte]: todayIsoDate() } },
      include: JOB_INCLUDE,
      order: [['id', 'ASC']],
    });
  }

  /** Một tin theo id (chỉ khi đang PUBLISHED & còn hạn — dùng cho tính lại). */
  static findActiveJob(jobId: number): Promise<Job | null> {
    return Job.findOne({
      where: { id: jobId, status: 'PUBLISHED', deadline: { [Op.gte]: todayIsoDate() } },
      include: JOB_INCLUDE,
    });
  }

  /** Tin theo id bất kể trạng thái (để báo lỗi 404/409 rõ ràng khi tính lại). */
  static findJob(jobId: number): Promise<Job | null> {
    return Job.findByPk(jobId, { include: JOB_INCLUDE });
  }

  /** Sinh viên đang hoạt động kèm dữ liệu hồ sơ để tính điểm Matching. */
  static listStudents(): Promise<User[]> {
    return User.findAll({
      where: { role: 'STUDENT', status: 'ACTIVE' },
      include: STUDENT_INCLUDE,
      order: [['id', 'ASC']],
    });
  }

  /** Một sinh viên theo id (kể cả khi không đủ điều kiện hiển thị — kiểm tra ở Service). */
  static findStudent(studentId: number): Promise<User | null> {
    return User.findOne({
      where: { id: studentId, role: 'STUDENT' },
      include: STUDENT_INCLUDE,
    });
  }
}
