'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Flag, MoreVertical } from 'lucide-react';
import {
  Badge,
  Card,
  Dropdown,
  EmptyState,
  Pagination,
  Select,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { REPORT_STATUSES, REPORT_TARGET_TYPES, type ReportStatus, type ReportTargetType } from '@/types/enums';
import type { AdminReportListDto, AdminReportListQuery } from '@/types/report';
import { REPORT_STATUS_LABELS, REPORT_TARGET_TYPE_LABELS, formatAdminDate } from './adminLabels';

type ReportFilter = ReportStatus | 'ALL';
type TargetFilter = ReportTargetType | 'ALL';

const STATUS_FILTERS: { value: ReportFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...REPORT_STATUSES.map((status) => ({ value: status, label: REPORT_STATUS_LABELS[status] })),
];

const TARGET_OPTIONS = [
  { value: 'ALL', label: 'Mọi đối tượng' },
  ...REPORT_TARGET_TYPES.map((type) => ({ value: type, label: REPORT_TARGET_TYPE_LABELS[type] })),
];

/**
 * Bảng quản lý báo cáo vi phạm (T19.2 / UC25):
 * lọc theo trạng thái & loại đối tượng, phân trang, xem đối tượng bị báo cáo.
 */
export function AdminReportListSection({
  initial,
  query,
}: {
  initial: AdminReportListDto;
  query: AdminReportListQuery;
}) {
  const router = useRouter();
  const activeFilter: ReportFilter = query.status ?? 'ALL';
  const targetFilter: TargetFilter = query.targetType ?? 'ALL';

  function applyFilters(patch: { status?: ReportFilter; targetType?: TargetFilter; page?: number }) {
    const params = new URLSearchParams();
    const status = patch.status !== undefined ? patch.status : activeFilter;
    const targetType = patch.targetType !== undefined ? patch.targetType : targetFilter;
    const page = patch.page ?? 1;

    if (status !== 'ALL') params.set('status', status);
    if (targetType !== 'ALL') params.set('targetType', targetType);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.push(qs ? `/admin/reports?${qs}` : '/admin/reports');
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Báo cáo vi phạm</h2>
        <p className="text-body-sm text-text-secondary">
          Xem xét báo cáo từ người dùng, kiểm tra đối tượng bị báo cáo và xử lý kèm ghi chú.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={item.value === activeFilter}
              onClick={() => applyFilters({ status: item.value })}
              className={cn(
                'inline-flex h-9 items-center rounded-full border px-3.5 text-body-sm font-medium transition-colors duration-150 ease-out',
                item.value === activeFilter
                  ? 'border-primary-600 bg-primary-600 text-text-inverse'
                  : 'border-border bg-surface text-text-secondary hover:bg-surface-hover',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Select
          containerClassName="w-full lg:max-w-xs"
          value={targetFilter}
          options={TARGET_OPTIONS}
          onChange={(event) => applyFilters({ targetType: event.target.value as TargetFilter })}
        />
      </div>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Flag className="h-6 w-6" aria-hidden="true" />}
            title="Không có báo cáo phù hợp"
            description="Hãy thử điều chỉnh bộ lọc trạng thái hoặc loại đối tượng."
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Đối tượng bị báo cáo</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Lý do</TableHead>
                <TableHead>Người báo cáo</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày gửi</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((report) => (
                  <motion.tr
                    key={report.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className="transition-colors duration-150 ease-out hover:bg-surface-hover"
                  >
                    <TableCell>
                      <Link
                        href={`/admin/reports/${report.id}`}
                        className="font-medium text-text-primary hover:text-primary-700"
                      >
                        {report.targetLabel ?? `#${report.targetId}`}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">{REPORT_TARGET_TYPE_LABELS[report.targetType]}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className="line-clamp-1 text-text-secondary">{report.reason}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-text-primary">{report.reporterName ?? '—'}</span>
                        <span className="text-body-sm text-text-tertiary">{report.reporterEmail ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={report.status} label={REPORT_STATUS_LABELS[report.status]} />
                    </TableCell>
                    <TableCell className="text-text-secondary">{formatAdminDate(report.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Dropdown
                        align="right"
                        trigger={
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-muted transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text-secondary">
                            <MoreVertical className="h-[18px] w-[18px]" aria-hidden="true" />
                          </span>
                        }
                        items={[
                          {
                            key: 'view',
                            label:
                              report.status === 'PENDING' || report.status === 'PROCESSING'
                                ? 'Xem & xử lý'
                                : 'Xem chi tiết',
                            icon: <Eye className="h-4 w-4" />,
                            href: `/admin/reports/${report.id}`,
                          },
                        ]}
                      />
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>

          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} báo cáo</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={(page) => applyFilters({ page })} />
          </div>
        </>
      )}
    </div>
  );
}
