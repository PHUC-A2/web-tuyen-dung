'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Building, CalendarRange, ChartColumn, Inbox, RotateCcw, Users } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  StatisticCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { AdminStatisticsDto, AdminStatisticsQuery } from '@/types/adminStatistics';
import { formatAdminDate } from './adminLabels';

const SERIES = [
  { key: 'students', label: 'Sinh viên', barClass: 'bg-primary-700' },
  { key: 'jobs', label: 'Tin tuyển dụng', barClass: 'bg-primary-500' },
  { key: 'applications', label: 'Đơn ứng tuyển', barClass: 'bg-primary-300' },
] as const;

const PRESETS: { label: string; startOf: (today: Date) => Date }[] = [
  { label: '7 ngày', startOf: (today) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6) },
  { label: '30 ngày', startOf: (today) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29) },
  { label: '3 tháng', startOf: (today) => new Date(today.getFullYear(), today.getMonth() - 2, 1) },
  { label: '12 tháng', startOf: (today) => new Date(today.getFullYear(), today.getMonth() - 11, 1) },
];

function formatNumber(value: number): string {
  return value.toLocaleString('vi-VN');
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Định dạng `YYYY-MM-DD` → `dd/mm/yyyy` không lệch múi giờ. */
function formatRangeDate(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Dashboard thống kê (T20.1 / UC26): số liệu sinh viên/doanh nghiệp/tin tuyển dụng/đơn ứng tuyển
 * theo khoảng thời gian, biểu đồ hoạt động theo tháng và danh sách doanh nghiệp chờ xác minh.
 */
export function AdminDashboardSection({
  initial,
  query,
}: {
  initial: AdminStatisticsDto;
  query: AdminStatisticsQuery;
}) {
  const router = useRouter();
  const [from, setFrom] = useState(query.from);
  const [to, setTo] = useState(query.to);

  const maxValue = useMemo(
    () =>
      initial.series.reduce(
        (max, point) => Math.max(max, point.students, point.jobs, point.applications),
        0,
      ),
    [initial.series],
  );
  const hasActivity = maxValue > 0;

  function applyRange(nextFrom: string, nextTo: string) {
    const params = new URLSearchParams();
    params.set('from', nextFrom);
    params.set('to', nextTo);
    router.push(`/admin?${params.toString()}`);
  }

  function applyPreset(startOf: (today: Date) => Date) {
    const today = new Date();
    applyRange(toIsoDate(startOf(today)), toIsoDate(today));
  }

  function resetRange() {
    const today = new Date();
    applyRange(toIsoDate(new Date(today.getFullYear(), today.getMonth() - 11, 1)), toIsoDate(today));
  }

  const cards = [
    { label: 'Sinh viên', value: initial.totals.students, icon: <Users className="h-6 w-6" aria-hidden="true" /> },
    { label: 'Doanh nghiệp', value: initial.totals.companies, icon: <Building className="h-6 w-6" aria-hidden="true" /> },
    { label: 'Tin tuyển dụng', value: initial.totals.jobs, icon: <Briefcase className="h-6 w-6" aria-hidden="true" /> },
    { label: 'Đơn ứng tuyển', value: initial.totals.applications, icon: <Inbox className="h-6 w-6" aria-hidden="true" /> },
  ];

  return (
    <motion.div
      className="flex flex-col gap-6"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.page, ease: EASE_OUT }}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Tổng quan hệ thống</h2>
        <p className="text-body-sm text-text-secondary">
          Số liệu hoạt động từ {formatRangeDate(initial.range.from)} đến {formatRangeDate(initial.range.to)}.
        </p>
      </div>

      <Card padding="md" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.startOf)}
              className="inline-flex h-9 items-center rounded-full border border-border bg-surface px-3.5 text-body-sm font-medium text-text-secondary transition-colors duration-150 ease-out hover:bg-surface-hover"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            type="date"
            label="Từ ngày"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
            containerClassName="sm:max-w-[200px]"
          />
          <Input
            type="date"
            label="Đến ngày"
            value={to}
            min={from}
            onChange={(event) => setTo(event.target.value)}
            containerClassName="sm:max-w-[200px]"
          />
          <div className="flex items-center gap-2">
            <Button
              onClick={() => applyRange(from, to)}
              leftIcon={<CalendarRange className="h-4 w-4" aria-hidden="true" />}
              disabled={!from || !to || from > to}
            >
              Áp dụng
            </Button>
            <Button
              variant="ghost"
              onClick={resetRange}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Đặt lại
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatisticCard
            key={card.label}
            label={card.label}
            value={formatNumber(card.value)}
            icon={card.icon}
            hint="Trong khoảng đã chọn"
          />
        ))}
      </div>

      <Card padding="lg" className="flex flex-col gap-5">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              <ChartColumn className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Hoạt động theo tháng
            </CardTitle>
            <CardDescription>Số lượng mới theo từng tháng trong khoảng thời gian đã chọn.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {SERIES.map((series) => (
              <span key={series.key} className="inline-flex items-center gap-1.5 text-caption text-text-secondary">
                <span className={cn('h-2.5 w-2.5 rounded-full', series.barClass)} aria-hidden="true" />
                {series.label}
              </span>
            ))}
          </div>
        </CardHeader>

        {hasActivity ? (
          <>
            <div className="overflow-x-auto" aria-hidden="true">
              <div className="flex min-w-full items-end gap-3">
                {initial.series.map((point) => (
                  <div key={point.period} className="flex min-w-[40px] flex-1 flex-col items-center gap-2">
                    <div className="flex h-40 w-full items-end justify-center gap-1">
                      {SERIES.map((series) => {
                        const value = point[series.key];
                        return (
                          <span
                            key={series.key}
                            title={`${series.label} ${point.label}: ${formatNumber(value)}`}
                            style={{ height: value === 0 ? 0 : Math.max(4, Math.round((value / maxValue) * 160)) }}
                            className={cn(
                              'w-2.5 rounded-t transition-opacity duration-150 ease-out hover:opacity-80',
                              series.barClass,
                            )}
                          />
                        );
                      })}
                    </div>
                    <span className="text-caption text-text-tertiary">{point.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="sr-only">
              Biểu đồ hoạt động theo tháng:{' '}
              {initial.series
                .map(
                  (point) =>
                    `${point.label}: ${point.students} sinh viên, ${point.jobs} tin tuyển dụng, ${point.applications} đơn ứng tuyển`,
                )
                .join('; ')}
              .
            </p>
          </>
        ) : (
          <EmptyState
            icon={<ChartColumn className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có dữ liệu trong khoảng thời gian"
            description="Hãy chọn khoảng thời gian khác để xem thống kê hoạt động."
          />
        )}
      </Card>

      <Card padding="lg" className="flex flex-col gap-4">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>Doanh nghiệp chờ xác minh</CardTitle>
            <CardDescription>
              {initial.pendingCompaniesTotal > 0
                ? `Có ${formatNumber(initial.pendingCompaniesTotal)} hồ sơ đang chờ xử lý.`
                : 'Không có hồ sơ nào đang chờ xử lý.'}
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Building className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/admin/companies?verificationStatus=PENDING')}
          >
            Xem tất cả
          </Button>
        </CardHeader>

        {initial.pendingCompanies.length === 0 ? (
          <EmptyState
            icon={<Building className="h-6 w-6" aria-hidden="true" />}
            title="Không có doanh nghiệp chờ xác minh"
            description="Mọi hồ sơ doanh nghiệp đã được xử lý."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doanh nghiệp</TableHead>
                <TableHead>Lĩnh vực</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initial.pendingCompanies.map((company) => (
                <TableRow key={company.id}>
                  <TableCell>
                    <Link
                      href={`/admin/companies/${company.id}`}
                      className="font-medium text-text-primary hover:text-primary-700"
                    >
                      {company.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-text-secondary">{company.industryName ?? '—'}</TableCell>
                  <TableCell className="text-text-secondary">{formatAdminDate(company.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/admin/companies/${company.id}`}
                      className="text-body-sm font-medium text-text-link hover:text-text-link-hover"
                    >
                      Xem xét
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </motion.div>
  );
}
