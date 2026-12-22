import { Model, Op, col, fn, literal, type ModelStatic, type WhereOptions } from 'sequelize';
import { Application, Company, Industry, Job, User } from '@/models';
import type { AdminPendingCompanyDto } from '@/types/adminStatistics';

/**
 * Repository cho T20.1 — Dashboard thống kê (UC26): đếm số lượng theo khoảng thời gian
 * trên các bảng `users`, `companies`, `jobs`, `applications`.
 */

export interface StatisticsDateRange {
  from: Date;
  to: Date;
}

export interface PendingCompanyResult {
  rows: AdminPendingCompanyDto[];
  count: number;
}

export class AdminStatisticsRepository {
  /** Số sinh viên tạo mới trong khoảng thời gian. */
  static countStudents(range: StatisticsDateRange): Promise<number> {
    return User.count({
      where: { role: 'STUDENT', createdAt: { [Op.between]: [range.from, range.to] } },
    });
  }

  /** Số doanh nghiệp tạo mới trong khoảng thời gian. */
  static countCompanies(range: StatisticsDateRange): Promise<number> {
    return Company.count({
      where: { createdAt: { [Op.between]: [range.from, range.to] } },
    });
  }

  /** Số tin tuyển dụng tạo mới trong khoảng thời gian. */
  static countJobs(range: StatisticsDateRange): Promise<number> {
    return Job.count({
      where: { createdAt: { [Op.between]: [range.from, range.to] } },
    });
  }

  /** Số đơn ứng tuyển trong khoảng thời gian (theo `applied_at`). */
  static countApplications(range: StatisticsDateRange): Promise<number> {
    return Application.count({
      where: { appliedAt: { [Op.between]: [range.from, range.to] } },
    });
  }

  static monthlyStudentCounts(range: StatisticsDateRange): Promise<Map<string, number>> {
    return AdminStatisticsRepository.countByMonth(User, 'createdAt', 'created_at', range);
  }

  static monthlyJobCounts(range: StatisticsDateRange): Promise<Map<string, number>> {
    return AdminStatisticsRepository.countByMonth(Job, 'createdAt', 'created_at', range);
  }

  static monthlyApplicationCounts(range: StatisticsDateRange): Promise<Map<string, number>> {
    return AdminStatisticsRepository.countByMonth(Application, 'appliedAt', 'applied_at', range);
  }

  /** Danh sách doanh nghiệp đang chờ xác minh (mới nhất trước) kèm tổng số. */
  static async listPendingCompanies(limit: number): Promise<PendingCompanyResult> {
    const { rows, count } = await Company.findAndCountAll({
      where: { verificationStatus: 'PENDING' },
      include: [{ model: Industry, as: 'industry', attributes: ['name'] }],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit,
    });

    return {
      rows: rows.map((company) => ({
        id: company.id,
        name: company.name,
        slug: company.slug,
        industryName:
          (company as Company & { industry?: { name: string } | null }).industry?.name ?? null,
        createdAt: company.createdAt.toISOString(),
      })),
      count,
    };
  }

  /** Gom nhóm số bản ghi theo tháng (`YYYY-MM`) trên một cột ngày. */
  private static async countByMonth(
    model: ModelStatic<Model>,
    attribute: string,
    field: string,
    range: StatisticsDateRange,
  ): Promise<Map<string, number>> {
    const rows = (await model.findAll({
      attributes: [
        [fn('DATE_FORMAT', col(field), '%Y-%m'), 'period'],
        [fn('COUNT', literal('*')), 'total'],
      ],
      where: { [attribute]: { [Op.between]: [range.from, range.to] } } as WhereOptions,
      group: [fn('DATE_FORMAT', col(field), '%Y-%m')],
      raw: true,
    })) as unknown as Array<{ period: string; total: number | string }>;

    const counts = new Map<string, number>();
    for (const row of rows) {
      counts.set(String(row.period), Number(row.total));
    }
    return counts;
  }
}
