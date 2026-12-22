import { Op, type IncludeOptions, type Transaction, type WhereOptions } from 'sequelize';
import {
  Application,
  Company,
  Industry,
  Job,
  JobSkill,
  Resume,
  Skill,
  User,
} from '@/models';
import type { ApplicationStatus } from '@/types/enums';
import type { ApplicationListQuery } from '@/types/application';

/**
 * Repository cho bảng `applications` (T14 — UC14/UC15). Kèm quan hệ tin tuyển dụng (đầy đủ
 * cho Job Card), CV đã dùng và sinh viên ứng tuyển.
 */

const COMPANY_INCLUDE: IncludeOptions = {
  model: Company,
  as: 'company',
  attributes: ['id', 'name', 'slug', 'logoUrl', 'province', 'verificationStatus'],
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

/** Tin tuyển dụng đầy đủ để dựng Job Card phía sinh viên. */
const JOB_INCLUDE: IncludeOptions = {
  model: Job,
  as: 'job',
  include: [COMPANY_INCLUDE, INDUSTRY_INCLUDE, SKILLS_INCLUDE],
};

const RESUME_INCLUDE: IncludeOptions = {
  model: Resume,
  as: 'resume',
  attributes: ['id', 'title'],
};

const STUDENT_INCLUDE: IncludeOptions = {
  model: User,
  as: 'student',
  attributes: ['id', 'fullName', 'avatarUrl'],
};

export interface CreateApplicationInput {
  jobId: number;
  studentId: number;
  resumeId: number | null;
  coverLetter: string | null;
  status?: ApplicationStatus;
}

export class ApplicationRepository {
  /** Đơn ứng tuyển kèm tin + CV + sinh viên (dùng cho trang chi tiết). */
  static findDetailById(id: number): Promise<Application | null> {
    return Application.findByPk(id, {
      include: [JOB_INCLUDE, RESUME_INCLUDE, STUDENT_INCLUDE],
    });
  }

  /** Kiểm tra trùng đơn ứng tuyển theo UNIQUE (job_id, student_id) — BR05. */
  static findByJobAndStudent(jobId: number, studentId: number): Promise<Application | null> {
    return Application.findOne({ where: { jobId, studentId }, attributes: ['id'] });
  }

  static create(input: CreateApplicationInput, transaction?: Transaction): Promise<Application> {
    return Application.create(
      {
        jobId: input.jobId,
        studentId: input.studentId,
        resumeId: input.resumeId,
        coverLetter: input.coverLetter,
        status: input.status ?? 'SUBMITTED',
        appliedAt: new Date(),
      },
      { transaction },
    );
  }

  static async updateStatus(
    id: number,
    status: ApplicationStatus,
    transaction?: Transaction,
  ): Promise<void> {
    await Application.update({ status }, { where: { id }, transaction });
  }

  /** T14.2 — danh sách đơn ứng tuyển của một sinh viên (kèm tin), lọc trạng thái & phân trang. */
  static async listByStudent(
    studentId: number,
    query: ApplicationListQuery,
  ): Promise<{ rows: Application[]; count: number }> {
    const where: WhereOptions = { studentId };
    if (query.status) where.status = query.status;

    return Application.findAndCountAll({
      where,
      include: [JOB_INCLUDE, RESUME_INCLUDE],
      order: [
        ['appliedAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  /** T14.3 — danh sách đơn ứng tuyển của một tin, lọc trạng thái & phân trang. */
  static listByJob(
    jobId: number,
    query: ApplicationListQuery,
  ): Promise<{ rows: Application[]; count: number }> {
    return ApplicationRepository.listByJobIds([jobId], query);
  }

  /** T14.3 — danh sách đơn ứng tuyển thuộc nhiều tin (dùng cho trang quản lý tổng hợp). */
  static async listByJobIds(
    jobIds: number[],
    query: ApplicationListQuery,
  ): Promise<{ rows: Application[]; count: number }> {
    if (jobIds.length === 0) return { rows: [], count: 0 };

    const where: WhereOptions = { jobId: { [Op.in]: jobIds } };
    if (query.status) where.status = query.status;

    return Application.findAndCountAll({
      where,
      include: [JOB_INCLUDE, RESUME_INCLUDE],
      order: [
        ['appliedAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }
}
