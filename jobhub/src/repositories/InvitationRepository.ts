import { type IncludeOptions, type Transaction, type WhereOptions } from 'sequelize';
import { Company, Industry, Invitation, Job, JobSkill, Skill, User } from '@/models';
import type { InvitationStatus } from '@/types/enums';
import type { InvitationListQuery } from '@/types/invitation';

/**
 * Repository cho bảng `invitations` (T15.2/T15.3 — UC17/UC18).
 * Lời mời luôn gắn một tin cụ thể (BR10); kèm quan hệ tin (đầy đủ cho Job Card phía sinh viên).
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

const JOB_INCLUDE: IncludeOptions = {
  model: Job,
  as: 'job',
  include: [COMPANY_INCLUDE, INDUSTRY_INCLUDE, SKILLS_INCLUDE],
};

const STUDENT_INCLUDE: IncludeOptions = {
  model: User,
  as: 'student',
  attributes: ['id', 'fullName', 'avatarUrl'],
};

export interface CreateInvitationInput {
  jobId: number;
  studentId: number;
  employerUserId: number;
  message: string | null;
  expiresAt: Date | null;
}

export class InvitationRepository {
  static findById(id: number): Promise<Invitation | null> {
    return Invitation.findByPk(id, { include: [JOB_INCLUDE, STUDENT_INCLUDE] });
  }

  /** Lời mời đang chờ phản hồi cho cặp (job, student) — chống gửi trùng (T15.2). */
  static findPendingByJobAndStudent(jobId: number, studentId: number): Promise<Invitation | null> {
    return Invitation.findOne({
      where: { jobId, studentId, status: 'PENDING' },
      attributes: ['id'],
    });
  }

  static create(input: CreateInvitationInput, transaction?: Transaction): Promise<Invitation> {
    return Invitation.create(
      {
        jobId: input.jobId,
        studentId: input.studentId,
        employerUserId: input.employerUserId,
        message: input.message,
        expiresAt: input.expiresAt,
      },
      { transaction },
    );
  }

  static async updateStatus(
    id: number,
    input: { status: InvitationStatus; respondedAt?: Date | null },
    transaction?: Transaction,
  ): Promise<void> {
    const payload: Record<string, unknown> = { status: input.status };
    if (input.respondedAt !== undefined) payload.respondedAt = input.respondedAt;
    await Invitation.update(payload, { where: { id }, transaction });
  }

  /** T15.2 — danh sách lời mời đã gửi của nhà tuyển dụng, lọc trạng thái & phân trang. */
  static async listByEmployer(
    employerUserId: number,
    query: InvitationListQuery,
  ): Promise<{ rows: Invitation[]; count: number }> {
    const where: WhereOptions = { employerUserId };
    if (query.status) where.status = query.status;

    return Invitation.findAndCountAll({
      where,
      include: [JOB_INCLUDE, STUDENT_INCLUDE],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  /** T15.3 — danh sách lời mời sinh viên nhận được, lọc trạng thái & phân trang. */
  static async listByStudent(
    studentId: number,
    query: InvitationListQuery,
  ): Promise<{ rows: Invitation[]; count: number }> {
    const where: WhereOptions = { studentId };
    if (query.status) where.status = query.status;

    return Invitation.findAndCountAll({
      where,
      include: [JOB_INCLUDE],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }
}
