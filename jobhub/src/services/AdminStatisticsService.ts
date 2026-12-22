import { AdminStatisticsRepository } from '@/repositories';
import type {
  AdminStatisticsDto,
  AdminStatisticsQuery,
  AdminStatisticsSeriesPointDto,
} from '@/types/adminStatistics';

/**
 * Nghiệp vụ dashboard thống kê (T20.1 — UC26).
 * Tổng hợp số liệu sinh viên/doanh nghiệp/tin tuyển dụng/đơn ứng tuyển theo khoảng thời gian
 * và chuỗi dữ liệu theo tháng cho biểu đồ.
 */

/** Chuỗi ngày `YYYY-MM-DD` theo giờ địa phương. */
function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfDay(value: string): Date {
  return new Date(`${value}T00:00:00.000`);
}

function endOfDay(value: string): Date {
  return new Date(`${value}T23:59:59.999`);
}

/** Danh sách khóa kỳ `YYYY-MM` bao trùm khoảng thời gian (tính theo tháng). */
function buildMonthKeys(from: Date, to: Date): string[] {
  const keys: string[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
  const last = new Date(to.getFullYear(), to.getMonth(), 1);
  while (cursor.getTime() <= last.getTime()) {
    keys.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`);
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return keys;
}

function labelForPeriod(period: string): string {
  const [year, month] = period.split('-');
  return `${month}/${year}`;
}

export class AdminStatisticsService {
  /** Khoảng thời gian mặc định: 12 tháng gần nhất (đầu tháng cách đây 11 tháng → hôm nay). */
  static defaultRange(today = new Date()): { from: string; to: string } {
    return {
      from: toDateString(new Date(today.getFullYear(), today.getMonth() - 11, 1)),
      to: toDateString(today),
    };
  }

  static async get(query: AdminStatisticsQuery): Promise<AdminStatisticsDto> {
    const from = startOfDay(query.from);
    const to = endOfDay(query.to);
    const range = { from, to };

    const [
      students,
      companies,
      jobs,
      applications,
      studentsByMonth,
      jobsByMonth,
      applicationsByMonth,
      pending,
    ] = await Promise.all([
      AdminStatisticsRepository.countStudents(range),
      AdminStatisticsRepository.countCompanies(range),
      AdminStatisticsRepository.countJobs(range),
      AdminStatisticsRepository.countApplications(range),
      AdminStatisticsRepository.monthlyStudentCounts(range),
      AdminStatisticsRepository.monthlyJobCounts(range),
      AdminStatisticsRepository.monthlyApplicationCounts(range),
      AdminStatisticsRepository.listPendingCompanies(5),
    ]);

    const series: AdminStatisticsSeriesPointDto[] = buildMonthKeys(from, to).map((period) => ({
      period,
      label: labelForPeriod(period),
      students: studentsByMonth.get(period) ?? 0,
      jobs: jobsByMonth.get(period) ?? 0,
      applications: applicationsByMonth.get(period) ?? 0,
    }));

    return {
      range: { from: query.from, to: query.to },
      totals: { students, companies, jobs, applications },
      series,
      pendingCompanies: pending.rows,
      pendingCompaniesTotal: pending.count,
    };
  }
}
