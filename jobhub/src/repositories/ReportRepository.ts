import { Op, type IncludeOptions, type Transaction, type WhereOptions } from 'sequelize';
import { Company, Job, Report, User } from '@/models';
import type { AdminReportListQuery } from '@/types/report';
import type { ReportStatus, ReportTargetType } from '@/types/enums';

/**
 * Repository cho bảng `reports` (T19.2 — UC25): truy vấn danh sách/chi tiết báo cáo vi phạm
 * và tra cứu đối tượng bị báo cáo (`target_type` + `target_id`, không dùng FK cứng).
 */

const REPORTER_INCLUDE: IncludeOptions = {
  model: User,
  as: 'reporter',
  attributes: ['id', 'fullName', 'email'],
};

const HANDLER_INCLUDE: IncludeOptions = {
  model: User,
  as: 'handler',
  attributes: ['id', 'fullName', 'email'],
};

export interface UpdateReportStatusInput {
  status: ReportStatus;
  handledBy: number;
  resolutionNote: string | null;
  handledAt: Date;
}

/** Kết quả tra cứu đối tượng bị báo cáo để hiển thị kèm báo cáo. */
export interface ReportTargetRecord {
  id: number;
  label: string;
  subtitle: string | null;
  slug: string | null;
}

export class ReportRepository {
  /** Danh sách báo cáo kèm người báo cáo; lọc theo trạng thái & loại đối tượng. */
  static list(query: AdminReportListQuery): Promise<{ rows: Report[]; count: number }> {
    const conditions: WhereOptions[] = [];
    if (query.status) conditions.push({ status: query.status });
    if (query.targetType) conditions.push({ targetType: query.targetType });

    return Report.findAndCountAll({
      where: conditions.length > 0 ? { [Op.and]: conditions } : {},
      include: [REPORTER_INCLUDE],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  static findById(id: number): Promise<Report | null> {
    return Report.findByPk(id);
  }

  /** Chi tiết báo cáo kèm người báo cáo và người xử lý (nếu đã xử lý). */
  static findDetailById(id: number): Promise<Report | null> {
    return Report.findByPk(id, { include: [REPORTER_INCLUDE, HANDLER_INCLUDE] });
  }

  static async updateStatus(
    id: number,
    input: UpdateReportStatusInput,
    transaction?: Transaction,
  ): Promise<void> {
    await Report.update(
      {
        status: input.status,
        handledBy: input.handledBy,
        resolutionNote: input.resolutionNote,
        handledAt: input.handledAt,
      },
      { where: { id }, transaction },
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Tra cứu đối tượng bị báo cáo                                           */
  /* ---------------------------------------------------------------------- */

  /** Tra cứu đối tượng bị báo cáo theo loại & tập id (dùng để hiển thị nhãn). */
  static async resolveTargets(
    type: ReportTargetType,
    ids: number[],
  ): Promise<ReportTargetRecord[]> {
    if (ids.length === 0) return [];

    if (type === 'USER') {
      const users = await User.findAll({
        where: { id: ids },
        attributes: ['id', 'fullName', 'email'],
      });
      return users.map((user) => ({
        id: user.id,
        label: user.fullName,
        subtitle: user.email,
        slug: null,
      }));
    }

    if (type === 'COMPANY') {
      const companies = await Company.findAll({
        where: { id: ids },
        attributes: ['id', 'name', 'slug'],
      });
      return companies.map((company) => ({
        id: company.id,
        label: company.name,
        subtitle: null,
        slug: company.slug,
      }));
    }

    const jobs = await Job.findAll({
      where: { id: ids },
      attributes: ['id', 'title', 'slug', 'companyId'],
      include: [{ model: Company, as: 'company', attributes: ['name'] }],
    });
    return jobs.map((job) => ({
      id: job.id,
      label: job.title,
      subtitle: (job as Job & { company?: { name: string } | null }).company?.name ?? null,
      slug: job.slug,
    }));
  }
}
