import {
  Op,
  literal,
  type IncludeOptions,
  type Transaction,
  type WhereOptions,
} from 'sequelize';
import { Application, Company, Industry, Invitation, Job, JobMajor, JobSkill, Major, Skill } from '@/models';
import type {
  JobEmploymentType,
  JobLevel,
  JobStatus,
  WorkMode,
} from '@/types/enums';
import type { AdminJobListQuery } from '@/types/adminJob';
import type { JobListQuery } from '@/types/job';

/**
 * Repository cho bảng `jobs` (T08 — quản lý tin của nhà tuyển dụng, T09 — tìm kiếm & xem chi tiết).
 * Bao gồm quan hệ `company`, `industry`, `job_skills` (+ `skill`) và `job_majors` (+ `major`).
 */

export interface CreateJobInput {
  companyId: number;
  createdBy: number;
  title: string;
  slug: string;
  description: string;
  requirements: string | null;
  benefits: string | null;
  industryId: number;
  employmentType: JobEmploymentType;
  jobLevel: JobLevel;
  workMode: WorkMode;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  isSalaryNegotiable: boolean;
  quantity: number;
  location: string | null;
  province: string | null;
  deadline: string;
  status?: JobStatus;
}

export type UpdateJobInput = Omit<CreateJobInput, 'companyId' | 'createdBy' | 'status'>;

export interface UpdateJobStatusInput {
  status: JobStatus;
  reviewedBy?: number | null;
  reviewedAt?: Date | null;
  rejectionReason?: string | null;
  publishedAt?: Date | null;
}

const COMPANY_INCLUDE: IncludeOptions = {
  model: Company,
  as: 'company',
  attributes: ['id', 'name', 'slug', 'logoUrl', 'province', 'verificationStatus', 'status'],
};

const INDUSTRY_INCLUDE: IncludeOptions = {
  model: Industry,
  as: 'industry',
  attributes: ['id', 'name'],
};

const SKILLS_INCLUDE: IncludeOptions = {
  model: JobSkill,
  as: 'jobSkills',
  attributes: ['skillId', 'requirementType', 'minProficiency'],
  include: [{ model: Skill, as: 'skill', attributes: ['id', 'name'] }],
};

const MAJORS_INCLUDE: IncludeOptions = {
  model: JobMajor,
  as: 'jobMajors',
  attributes: ['majorId', 'relevance'],
  include: [{ model: Major, as: 'major', attributes: ['id', 'name'] }],
};

const DETAIL_INCLUDE: IncludeOptions[] = [
  COMPANY_INCLUDE,
  INDUSTRY_INCLUDE,
  SKILLS_INCLUDE,
  MAJORS_INCLUDE,
];

/** T18.1 — doanh nghiệp kèm đầy đủ thông tin liên hệ phục vụ admin kiểm duyệt tin. */
const ADMIN_COMPANY_INCLUDE: IncludeOptions = {
  model: Company,
  as: 'company',
  attributes: [
    'id',
    'name',
    'slug',
    'logoUrl',
    'province',
    'verificationStatus',
    'email',
    'phone',
    'address',
    'website',
  ],
  include: [{ model: Industry, as: 'industry', attributes: ['id', 'name'] }],
};

const ADMIN_DETAIL_INCLUDE: IncludeOptions[] = [
  ADMIN_COMPANY_INCLUDE,
  INDUSTRY_INCLUDE,
  SKILLS_INCLUDE,
  MAJORS_INCLUDE,
];

const LIST_INCLUDE: IncludeOptions[] = [COMPANY_INCLUDE, INDUSTRY_INCLUDE, SKILLS_INCLUDE];

/** Ngày hôm nay theo giờ địa phương (YYYY-MM-DD) để so hạn ứng tuyển. */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Chuyển mức lương sang chuỗi để khớp kiểu DECIMAL của Sequelize. */
function toSalary(value: number | null): string | null {
  return value === null ? null : String(value);
}

/** Bọc từ khóa tìm kiếm thành chuỗi literal SQL an toàn (escape `'` và `\`). */
function sqlEscape(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

export class JobRepository {
  static findById(id: number): Promise<Job | null> {
    return Job.findByPk(id);
  }

  static findByIdWithRelations(id: number): Promise<Job | null> {
    return Job.findByPk(id, { include: DETAIL_INCLUDE });
  }

  /** T18.1 — chi tiết tin kèm doanh nghiệp đầy đủ thông tin liên hệ để admin kiểm duyệt. */
  static findDetailForAdmin(id: number): Promise<Job | null> {
    return Job.findByPk(id, { include: ADMIN_DETAIL_INCLUDE });
  }

  static findBySlug(slug: string): Promise<Job | null> {
    return Job.findOne({ where: { slug }, attributes: ['id'] });
  }

  static findBySlugWithRelations(slug: string): Promise<Job | null> {
    return Job.findOne({ where: { slug }, include: DETAIL_INCLUDE });
  }

  /** Nạp danh sách tin theo tập id kèm quan hệ cho Job Card (giữ đúng thứ hạng đã xếp). */
  static listWithRelationsByIds(ids: number[]): Promise<Job[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return Job.findAll({ where: { id: { [Op.in]: ids } }, include: LIST_INCLUDE });
  }

  /** Tìm tin theo id trong phạm vi doanh nghiệp sở hữu (BR03). */
  static findOwnedById(id: number, companyId: number): Promise<Job | null> {
    return Job.findOne({ where: { id, companyId }, include: DETAIL_INCLUDE });
  }

  static async create(input: CreateJobInput, transaction?: Transaction): Promise<Job> {
    return Job.create(
      {
        companyId: input.companyId,
        createdBy: input.createdBy,
        title: input.title,
        slug: input.slug,
        description: input.description,
        requirements: input.requirements,
        benefits: input.benefits,
        industryId: input.industryId,
        employmentType: input.employmentType,
        jobLevel: input.jobLevel,
        workMode: input.workMode,
        salaryMin: toSalary(input.salaryMin),
        salaryMax: toSalary(input.salaryMax),
        salaryCurrency: input.salaryCurrency,
        isSalaryNegotiable: input.isSalaryNegotiable,
        quantity: input.quantity,
        location: input.location,
        province: input.province,
        deadline: input.deadline,
        status: input.status ?? 'DRAFT',
      },
      { transaction },
    );
  }

  static async update(id: number, input: UpdateJobInput, transaction?: Transaction): Promise<void> {
    await Job.update(
      {
        title: input.title,
        slug: input.slug,
        description: input.description,
        requirements: input.requirements,
        benefits: input.benefits,
        industryId: input.industryId,
        employmentType: input.employmentType,
        jobLevel: input.jobLevel,
        workMode: input.workMode,
        salaryMin: toSalary(input.salaryMin),
        salaryMax: toSalary(input.salaryMax),
        salaryCurrency: input.salaryCurrency,
        isSalaryNegotiable: input.isSalaryNegotiable,
        quantity: input.quantity,
        location: input.location,
        province: input.province,
        deadline: input.deadline,
      },
      { where: { id }, transaction },
    );
  }

  /** Cập nhật vòng đời trạng thái; chỉ ghi các trường được truyền vào (T08.2). */
  static async updateStatus(
    id: number,
    input: UpdateJobStatusInput,
    transaction?: Transaction,
  ): Promise<void> {
    const payload: Record<string, unknown> = { status: input.status };
    if (input.reviewedBy !== undefined) payload.reviewedBy = input.reviewedBy;
    if (input.reviewedAt !== undefined) payload.reviewedAt = input.reviewedAt;
    if (input.rejectionReason !== undefined) payload.rejectionReason = input.rejectionReason;
    if (input.publishedAt !== undefined) payload.publishedAt = input.publishedAt;

    await Job.update(payload, { where: { id }, transaction });
  }

  static async destroy(id: number, transaction?: Transaction): Promise<void> {
    await Job.destroy({ where: { id }, transaction });
  }

  /** Số ứng tuyển + lời mời đã phát sinh — dùng để quyết định xóa vật lý hay xóa mềm. */
  static async countRelated(id: number): Promise<number> {
    const [applications, invitations] = await Promise.all([
      Application.count({ where: { jobId: id } }),
      Invitation.count({ where: { jobId: id } }),
    ]);
    return applications + invitations;
  }

  /** Danh sách id tin thuộc doanh nghiệp (dùng để gom ứng tuyển/lời mời theo doanh nghiệp). */
  static async listIdsByCompany(companyId: number): Promise<number[]> {
    const rows = await Job.findAll({ where: { companyId }, attributes: ['id'] });
    return rows.map((row) => row.id);
  }

  /** T08.3 — danh sách tin theo doanh nghiệp sở hữu kèm lọc trạng thái & phân trang. */
  static async listManaged(
    companyId: number,
    query: JobListQuery,
  ): Promise<{ rows: Job[]; count: number }> {
    const where: WhereOptions = { companyId };
    if (query.status) where.status = query.status;
    if (query.keyword) {
      where.title = { [Op.like]: `%${query.keyword}%` };
    }

    return Job.findAndCountAll({
      where,
      include: LIST_INCLUDE,
      order: [
        ['updatedAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  /**
   * T18.1 — danh sách tin cho admin kiểm duyệt: lọc theo trạng thái & từ khóa, sắp xếp
   * theo thời điểm cập nhật (tin vừa gửi duyệt lên đầu) kèm doanh nghiệp & lĩnh vực.
   */
  static async listForAdmin(query: AdminJobListQuery): Promise<{ rows: Job[]; count: number }> {
    const where: WhereOptions = {};
    if (query.status) where.status = query.status;
    if (query.keyword) where.title = { [Op.like]: `%${query.keyword}%` };

    return Job.findAndCountAll({
      where,
      include: [COMPANY_INCLUDE, INDUSTRY_INCLUDE],
      order: [
        ['updatedAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  /**
   * T09.1 — danh sách tin công khai: chỉ tin PUBLISHED còn hạn (BR04) kèm đầy đủ
   * bộ lọc (ngành, kỹ năng, địa điểm, mức lương, hình thức, cấp bậc). Từ khóa được
   * đối chiếu trên mọi tiêu chí của tin (tiêu đề, mô tả, yêu cầu, quyền lợi, địa điểm,
   * tên doanh nghiệp, ngành nghề, kỹ năng và ngành học liên quan).
   */
  static async listPublic(query: JobListQuery): Promise<{ rows: Job[]; count: number }> {
    const conditions: WhereOptions[] = [
      { status: 'PUBLISHED' },
      { deadline: { [Op.gte]: todayIsoDate() } },
      // Doanh nghiệp bị khóa: ẩn toàn bộ tin khỏi trang công khai.
      literal(
        `EXISTS (SELECT 1 FROM companies c WHERE c.id = \`Job\`.\`company_id\` AND c.status = 'ACTIVE')`,
      ),
    ];

    if (query.industryId) conditions.push({ industryId: query.industryId });
    if (query.province) conditions.push({ province: query.province });
    if (query.employmentType) conditions.push({ employmentType: query.employmentType });
    if (query.jobLevel) conditions.push({ jobLevel: query.jobLevel });
    if (query.workMode) conditions.push({ workMode: query.workMode });

    if (query.salaryMin !== undefined) {
      conditions.push({
        [Op.or]: [{ salaryMax: { [Op.gte]: query.salaryMin } }, { salaryMax: null }],
      });
    }
    if (query.salaryMax !== undefined) {
      conditions.push({
        [Op.or]: [{ salaryMin: { [Op.lte]: query.salaryMax } }, { salaryMin: null }],
      });
    }

    if (query.skillIds && query.skillIds.length > 0) {
      const ids = query.skillIds.map((id) => Number(id)).join(',');
      conditions.push(
        literal(`\`Job\`.\`id\` IN (SELECT job_id FROM job_skills WHERE skill_id IN (${ids}))`),
      );
    }

    if (query.keyword) {
      const like = sqlEscape(`%${query.keyword}%`);
      conditions.push(
        literal(
          `(
            \`Job\`.\`title\` LIKE ${like}
            OR \`Job\`.\`description\` LIKE ${like}
            OR \`Job\`.\`requirements\` LIKE ${like}
            OR \`Job\`.\`benefits\` LIKE ${like}
            OR \`Job\`.\`location\` LIKE ${like}
            OR \`Job\`.\`province\` LIKE ${like}
            OR EXISTS (SELECT 1 FROM companies c WHERE c.id = \`Job\`.\`company_id\` AND c.name LIKE ${like})
            OR EXISTS (SELECT 1 FROM industries i WHERE i.id = \`Job\`.\`industry_id\` AND i.name LIKE ${like})
            OR EXISTS (SELECT 1 FROM job_skills js JOIN skills s ON s.id = js.skill_id WHERE js.job_id = \`Job\`.\`id\` AND s.name LIKE ${like})
            OR EXISTS (SELECT 1 FROM job_majors jm JOIN majors m ON m.id = jm.major_id WHERE jm.job_id = \`Job\`.\`id\` AND m.name LIKE ${like})
          )`,
        ),
      );
    }

    return Job.findAndCountAll({
      where: { [Op.and]: conditions },
      include: LIST_INCLUDE,
      order: [
        ['publishedAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }
}
