'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Eye, MoreVertical } from 'lucide-react';
import {
  Card,
  Dropdown,
  EmptyState,
  Pagination,
  SearchInput,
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
import { JOB_STATUSES, type JobStatus } from '@/types/enums';
import type { AdminJobListDto, AdminJobListQuery } from '@/types/adminJob';
import { JOB_EMPLOYMENT_TYPE_LABELS, JOB_STATUS_LABELS, formatJobDate } from '@/components/job/jobLabels';
import { formatAdminDate } from './adminLabels';

type JobFilter = JobStatus | 'ALL';

const FILTERS: { value: JobFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...JOB_STATUSES.map((status) => ({ value: status, label: JOB_STATUS_LABELS[status] })),
];

/**
 * Bảng kiểm duyệt tin tuyển dụng (T18.1 / UC22):
 * lọc theo trạng thái, tìm kiếm và phân trang; mặc định xem tin chờ duyệt.
 */
export function AdminJobListSection({
  initial,
  query,
}: {
  initial: AdminJobListDto;
  query: AdminJobListQuery;
}) {
  const router = useRouter();
  const [keyword, setKeyword] = useState(query.keyword ?? '');
  const activeFilter: JobFilter = query.status ?? 'ALL';

  function applyFilters(patch: { status?: JobFilter; keyword?: string; page?: number }) {
    const params = new URLSearchParams();
    const status = patch.status !== undefined ? patch.status : activeFilter;
    const kw = patch.keyword !== undefined ? patch.keyword : query.keyword ?? '';
    const page = patch.page ?? 1;

    if (status !== 'ALL') params.set('status', status);
    if (kw) params.set('keyword', kw);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.push(qs ? `/admin/jobs?${qs}` : '/admin/jobs');
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Kiểm duyệt tin tuyển dụng</h2>
        <p className="text-body-sm text-text-secondary">
          Xem nội dung tin do nhà tuyển dụng gửi và duyệt đăng hoặc từ chối kèm lý do.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => (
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
        <SearchInput
          value={keyword}
          onValueChange={setKeyword}
          onSearch={(value) => applyFilters({ keyword: value })}
          placeholder="Tìm theo tiêu đề hoặc doanh nghiệp..."
          containerClassName="w-full lg:max-w-sm"
        />
      </div>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Briefcase className="h-6 w-6" aria-hidden="true" />}
            title="Không có tin tuyển dụng phù hợp"
            description="Hãy thử điều chỉnh bộ lọc trạng thái hoặc từ khóa tìm kiếm."
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tin tuyển dụng</TableHead>
                <TableHead>Lĩnh vực</TableHead>
                <TableHead>Hình thức</TableHead>
                <TableHead>Địa điểm</TableHead>
                <TableHead>Hạn ứng tuyển</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày gửi</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((job) => (
                  <motion.tr
                    key={job.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className="transition-colors duration-150 ease-out hover:bg-surface-hover"
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <Link
                          href={`/admin/jobs/${job.id}`}
                          className="font-medium text-text-primary hover:text-primary-700"
                        >
                          {job.title}
                        </Link>
                        <span className="text-body-sm text-text-tertiary">{job.companyName || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-text-secondary">{job.industryName ?? '—'}</TableCell>
                    <TableCell className="text-text-secondary">
                      {JOB_EMPLOYMENT_TYPE_LABELS[job.employmentType]}
                    </TableCell>
                    <TableCell className="text-text-secondary">{job.province ?? '—'}</TableCell>
                    <TableCell className="text-text-secondary">{formatJobDate(job.deadline)}</TableCell>
                    <TableCell>
                      <StatusBadge status={job.status} label={JOB_STATUS_LABELS[job.status]} />
                    </TableCell>
                    <TableCell className="text-text-secondary">{formatAdminDate(job.createdAt)}</TableCell>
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
                            label: job.status === 'PENDING_APPROVAL' ? 'Xem & kiểm duyệt' : 'Xem chi tiết',
                            icon: <Eye className="h-4 w-4" />,
                            href: `/admin/jobs/${job.id}`,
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
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} tin tuyển dụng</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={(page) => applyFilters({ page })} />
          </div>
        </>
      )}
    </div>
  );
}
