import { Op, literal, type IncludeOptions, type WhereOptions } from 'sequelize';
import {
  Major,
  Skill,
  StudentEducation,
  StudentExperience,
  StudentProfile,
  StudentProject,
  StudentSkill,
  StudentWorkPreference,
  University,
  User,
} from '@/models';
import type { CandidateListQuery } from '@/types/candidate';

/**
 * Repository phục vụ tìm kiếm & xem hồ sơ sinh viên cho nhà tuyển dụng (T10 — UC10).
 *
 * Tôn trọng `profile_visibility` (BR09): chỉ trả hồ sơ có phạm vi PUBLIC/EMPLOYERS.
 * Bộ lọc dùng EXISTS trên bảng liên quan để giữ phân trang chính xác (không nhân bản dòng).
 */

/** Phạm vi hồ sơ mà nhà tuyển dụng được phép xem (BR09). */
const ALLOWED_VISIBILITIES = `('PUBLIC','EMPLOYERS')`;

/** Bọc từ khóa LIKE an toàn (escape `'` và `\`). */
function sqlEscape(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

/** Danh sách hồ sơ dùng cho Candidate Card (đủ dữ liệu tóm tắt + đếm số lượng). */
const LIST_INCLUDE: IncludeOptions[] = [
  {
    model: StudentProfile,
    as: 'studentProfile',
    attributes: ['userId', 'headline', 'province', 'desiredPosition', 'profileVisibility'],
  },
  {
    model: StudentEducation,
    as: 'educations',
    attributes: ['id', 'universityId', 'majorId', 'degree', 'studyYear', 'isCurrent'],
    include: [
      { model: University, as: 'university', attributes: ['id', 'name'] },
      { model: Major, as: 'major', attributes: ['id', 'name'] },
    ],
  },
  {
    model: StudentSkill,
    as: 'studentSkills',
    attributes: ['id', 'skillId', 'proficiency', 'yearsExperience'],
    include: [{ model: Skill, as: 'skill', attributes: ['id', 'name', 'category'] }],
  },
  { model: StudentWorkPreference, as: 'workPreferences', attributes: ['workMode'] },
  { model: StudentExperience, as: 'experiences', attributes: ['id'] },
  { model: StudentProject, as: 'projects', attributes: ['id'] },
];

/** Danh sách hồ sơ đầy đủ cho trang chi tiết ứng viên. */
const DETAIL_INCLUDE: IncludeOptions[] = [
  {
    model: StudentProfile,
    as: 'studentProfile',
    required: true,
    attributes: [
      'userId',
      'headline',
      'bio',
      'province',
      'desiredPosition',
      'desiredSalaryMin',
      'desiredSalaryMax',
      'salaryCurrency',
      'profileVisibility',
      'updatedAt',
    ],
    // BR09 — chỉ hồ sơ trong phạm vi được phép hiển thị.
    where: { profileVisibility: { [Op.in]: ['PUBLIC', 'EMPLOYERS'] } },
  },
  {
    model: StudentEducation,
    as: 'educations',
    attributes: [
      'id',
      'universityId',
      'majorId',
      'degree',
      'studyYear',
      'startYear',
      'endYear',
      'isCurrent',
      'description',
    ],
    include: [
      { model: University, as: 'university', attributes: ['id', 'name'] },
      { model: Major, as: 'major', attributes: ['id', 'name'] },
    ],
  },
  {
    model: StudentSkill,
    as: 'studentSkills',
    attributes: ['id', 'skillId', 'proficiency', 'yearsExperience'],
    include: [{ model: Skill, as: 'skill', attributes: ['id', 'name', 'category'] }],
  },
  { model: StudentWorkPreference, as: 'workPreferences', attributes: ['workMode'] },
  {
    model: StudentExperience,
    as: 'experiences',
    attributes: [
      'id',
      'companyName',
      'position',
      'employmentType',
      'description',
      'startDate',
      'endDate',
      'isCurrent',
    ],
  },
  {
    model: StudentProject,
    as: 'projects',
    attributes: [
      'id',
      'name',
      'description',
      'role',
      'githubUrl',
      'demoUrl',
      'imageUrl',
      'startDate',
      'endDate',
      'isFeatured',
    ],
    include: [{ model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } }],
  },
];

export class CandidateRepository {
  /** T10.1 — danh sách sinh viên theo bộ lọc (chỉ hồ sơ được phép hiển thị), có phân trang. */
  static async listCandidates(query: CandidateListQuery): Promise<{ rows: User[]; count: number }> {
    const conditions: WhereOptions[] = [{ role: 'STUDENT' }, { status: 'ACTIVE' }];

    // BR09 — chỉ sinh viên có hồ sơ trong phạm vi cho phép hiển thị.
    conditions.push(
      literal(
        `EXISTS (SELECT 1 FROM student_profiles sp WHERE sp.user_id = \`User\`.\`id\` AND sp.profile_visibility IN ${ALLOWED_VISIBILITIES})`,
      ),
    );

    if (query.keyword) {
      const like = sqlEscape(`%${query.keyword}%`);
      conditions.push(
        literal(
          `(
            \`User\`.\`full_name\` LIKE ${like}
            OR EXISTS (SELECT 1 FROM student_profiles sp WHERE sp.user_id = \`User\`.\`id\` AND (sp.headline LIKE ${like} OR sp.bio LIKE ${like} OR sp.desired_position LIKE ${like} OR sp.province LIKE ${like}))
            OR EXISTS (SELECT 1 FROM student_educations se JOIN universities u ON u.id = se.university_id JOIN majors mj ON mj.id = se.major_id WHERE se.student_id = \`User\`.\`id\` AND (u.name LIKE ${like} OR mj.name LIKE ${like} OR se.degree LIKE ${like}))
            OR EXISTS (SELECT 1 FROM student_skills ss JOIN skills s ON s.id = ss.skill_id WHERE ss.student_id = \`User\`.\`id\` AND s.name LIKE ${like})
            OR EXISTS (SELECT 1 FROM student_experiences sx WHERE sx.student_id = \`User\`.\`id\` AND (sx.company_name LIKE ${like} OR sx.position LIKE ${like} OR sx.description LIKE ${like}))
            OR EXISTS (SELECT 1 FROM student_projects pj WHERE pj.student_id = \`User\`.\`id\` AND (pj.name LIKE ${like} OR pj.role LIKE ${like} OR pj.description LIKE ${like}))
          )`,
        ),
      );
    }
    if (query.universityId) {
      conditions.push(
        literal(
          `EXISTS (SELECT 1 FROM student_educations se WHERE se.student_id = \`User\`.\`id\` AND se.university_id = ${Number(query.universityId)})`,
        ),
      );
    }
    if (query.majorId) {
      conditions.push(
        literal(
          `EXISTS (SELECT 1 FROM student_educations se WHERE se.student_id = \`User\`.\`id\` AND se.major_id = ${Number(query.majorId)})`,
        ),
      );
    }
    if (query.studyYear) {
      conditions.push(
        literal(
          `EXISTS (SELECT 1 FROM student_educations se WHERE se.student_id = \`User\`.\`id\` AND se.study_year = ${Number(query.studyYear)})`,
        ),
      );
    }
    if (query.skillIds && query.skillIds.length > 0) {
      const ids = query.skillIds.map((id) => Number(id)).join(',');
      conditions.push(
        literal(
          `EXISTS (SELECT 1 FROM student_skills ss WHERE ss.student_id = \`User\`.\`id\` AND ss.skill_id IN (${ids}))`,
        ),
      );
    }
    if (query.hasExperience) {
      conditions.push(
        literal(`EXISTS (SELECT 1 FROM student_experiences se WHERE se.student_id = \`User\`.\`id\`)`),
      );
    }
    if (query.workMode) {
      conditions.push(
        literal(
          `EXISTS (SELECT 1 FROM student_work_preferences swp WHERE swp.student_id = \`User\`.\`id\` AND swp.work_mode = ${sqlEscape(query.workMode)})`,
        ),
      );
    }

    return User.findAndCountAll({
      where: { [Op.and]: conditions },
      attributes: ['id', 'fullName', 'avatarUrl'],
      order: [['id', 'DESC']],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    });
  }

  /** Nạp dữ liệu tóm tắt cho danh sách ứng viên theo tập id (giữ đúng trang đã phân). */
  static listWithRelationsByIds(ids: number[]): Promise<User[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return User.findAll({
      where: { id: { [Op.in]: ids } },
      include: LIST_INCLUDE,
    });
  }

  /** T10.2 — chi tiết một hồ sơ sinh viên trong phạm vi được phép hiển thị (BR09). */
  static findVisibleById(userId: number): Promise<User | null> {
    return User.findOne({
      where: { id: userId, role: 'STUDENT', status: 'ACTIVE' },
      include: DETAIL_INCLUDE,
    });
  }
}
