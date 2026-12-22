import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Unit test tầng Service cho T20.1 (Dashboard thống kê — UC26).
 * Mock Repository để kiểm thử tổng hợp số liệu, chuỗi dữ liệu theo tháng và danh sách
 * doanh nghiệp chờ xác minh.
 */
vi.mock('@/repositories', () => ({
  AdminStatisticsRepository: {
    countStudents: vi.fn(),
    countCompanies: vi.fn(),
    countJobs: vi.fn(),
    countApplications: vi.fn(),
    monthlyStudentCounts: vi.fn(),
    monthlyJobCounts: vi.fn(),
    monthlyApplicationCounts: vi.fn(),
    listPendingCompanies: vi.fn(),
  },
}));

import { AdminStatisticsRepository } from '@/repositories';
import { AdminStatisticsService } from './AdminStatisticsService';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(AdminStatisticsRepository.countStudents).mockResolvedValue(0);
  vi.mocked(AdminStatisticsRepository.countCompanies).mockResolvedValue(0);
  vi.mocked(AdminStatisticsRepository.countJobs).mockResolvedValue(0);
  vi.mocked(AdminStatisticsRepository.countApplications).mockResolvedValue(0);
  vi.mocked(AdminStatisticsRepository.monthlyStudentCounts).mockResolvedValue(new Map());
  vi.mocked(AdminStatisticsRepository.monthlyJobCounts).mockResolvedValue(new Map());
  vi.mocked(AdminStatisticsRepository.monthlyApplicationCounts).mockResolvedValue(new Map());
  vi.mocked(AdminStatisticsRepository.listPendingCompanies).mockResolvedValue({ rows: [], count: 0 });
});

describe('T20.1 — AdminStatisticsService.defaultRange', () => {
  it('trả khoảng 12 tháng gần nhất tính đến hôm nay', () => {
    const range = AdminStatisticsService.defaultRange(new Date('2026-12-22T10:00:00'));
    expect(range).toEqual({ from: '2026-01-01', to: '2026-12-22' });
  });
});

describe('T20.1 — AdminStatisticsService.get', () => {
  it('tổng hợp số liệu và dựng chuỗi dữ liệu theo tháng', async () => {
    vi.mocked(AdminStatisticsRepository.countStudents).mockResolvedValue(120);
    vi.mocked(AdminStatisticsRepository.countCompanies).mockResolvedValue(8);
    vi.mocked(AdminStatisticsRepository.countJobs).mockResolvedValue(35);
    vi.mocked(AdminStatisticsRepository.countApplications).mockResolvedValue(210);
    vi.mocked(AdminStatisticsRepository.monthlyStudentCounts).mockResolvedValue(
      new Map([
        ['2026-01', 10],
        ['2026-02', 20],
      ]),
    );
    vi.mocked(AdminStatisticsRepository.monthlyJobCounts).mockResolvedValue(new Map([['2026-02', 5]]));
    vi.mocked(AdminStatisticsRepository.monthlyApplicationCounts).mockResolvedValue(
      new Map([['2026-01', 7]]),
    );
    vi.mocked(AdminStatisticsRepository.listPendingCompanies).mockResolvedValue({
      rows: [
        { id: 5, name: 'Acme', slug: 'acme', industryName: 'CNTT', createdAt: '2026-02-01T00:00:00.000Z' },
      ],
      count: 3,
    });

    const result = await AdminStatisticsService.get({ from: '2026-01-01', to: '2026-03-31' });

    expect(result.range).toEqual({ from: '2026-01-01', to: '2026-03-31' });
    expect(result.totals).toEqual({ students: 120, companies: 8, jobs: 35, applications: 210 });
    expect(result.series.map((point) => point.period)).toEqual(['2026-01', '2026-02', '2026-03']);
    expect(result.series[0]).toEqual({
      period: '2026-01',
      label: '01/2026',
      students: 10,
      jobs: 0,
      applications: 7,
    });
    expect(result.series[1]).toEqual({
      period: '2026-02',
      label: '02/2026',
      students: 20,
      jobs: 5,
      applications: 0,
    });
    expect(result.series[2]).toEqual({
      period: '2026-03',
      label: '03/2026',
      students: 0,
      jobs: 0,
      applications: 0,
    });
    expect(result.pendingCompanies).toHaveLength(1);
    expect(result.pendingCompaniesTotal).toBe(3);
  });
});
