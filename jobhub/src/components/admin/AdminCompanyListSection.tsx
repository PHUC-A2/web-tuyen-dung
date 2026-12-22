'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, Eye, MoreVertical } from 'lucide-react';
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
import { VERIFICATION_STATUSES, type VerificationStatus } from '@/types/enums';
import {
  ADMIN_COMPANY_STATUS_LABELS,
  type AdminCompanyListDto,
  type AdminCompanyListQuery,
} from '@/types/admin';
import { formatAdminDate, VERIFICATION_STATUS_LABELS } from './adminLabels';

type CompanyFilter = VerificationStatus | 'ALL';

const FILTERS: { value: CompanyFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...VERIFICATION_STATUSES.map((status) => ({ value: status, label: VERIFICATION_STATUS_LABELS[status] })),
];

/**
 * Bảng quản trị xác minh doanh nghiệp (T17.2 / UC21):
 * lọc theo trạng thái xác minh, tìm kiếm và phân trang.
 */
export function AdminCompanyListSection({
  initial,
  query,
}: {
  initial: AdminCompanyListDto;
  query: AdminCompanyListQuery;
}) {
  const router = useRouter();
  const [keyword, setKeyword] = useState(query.keyword ?? '');
  const activeFilter: CompanyFilter = query.verificationStatus ?? 'ALL';

  function applyFilters(patch: { verificationStatus?: CompanyFilter; keyword?: string; page?: number }) {
    const params = new URLSearchParams();
    const status = patch.verificationStatus !== undefined ? patch.verificationStatus : activeFilter;
    const kw = patch.keyword !== undefined ? patch.keyword : query.keyword ?? '';
    const page = patch.page ?? 1;

    if (status !== 'ALL') params.set('verificationStatus', status);
    if (kw) params.set('keyword', kw);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.push(qs ? `/admin/companies?${qs}` : '/admin/companies');
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Xác minh doanh nghiệp</h2>
        <p className="text-body-sm text-text-secondary">
          Xem xét hồ sơ doanh nghiệp và duyệt hoặc từ chối yêu cầu xác minh.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={item.value === activeFilter}
              onClick={() => applyFilters({ verificationStatus: item.value })}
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
          placeholder="Tìm theo tên, mã số thuế hoặc email..."
          containerClassName="w-full lg:max-w-sm"
        />
      </div>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
            title="Không có doanh nghiệp phù hợp"
            description="Hãy thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm."
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doanh nghiệp</TableHead>
                <TableHead>Người sở hữu</TableHead>
                <TableHead>Lĩnh vực</TableHead>
                <TableHead>Mã số thuế</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày gửi</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((company) => (
                  <motion.tr
                    key={company.id}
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
                          href={`/admin/companies/${company.id}`}
                          className="font-medium text-text-primary hover:text-primary-700"
                        >
                          {company.name}
                        </Link>
                        <span className="text-body-sm text-text-tertiary">{company.email ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-text-primary">{company.ownerName ?? '—'}</span>
                        <span className="text-body-sm text-text-tertiary">{company.ownerEmail ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-text-secondary">{company.industryName ?? '—'}</TableCell>
                    <TableCell className="text-text-secondary">{company.taxCode ?? '—'}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          status={company.verificationStatus}
                          label={VERIFICATION_STATUS_LABELS[company.verificationStatus]}
                        />
                        {company.status === 'LOCKED' ? (
                          <StatusBadge
                            status={company.status}
                            label={ADMIN_COMPANY_STATUS_LABELS[company.status]}
                          />
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-text-secondary">{formatAdminDate(company.createdAt)}</TableCell>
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
                            label: company.verificationStatus === 'PENDING' ? 'Xem xét hồ sơ' : 'Xem chi tiết',
                            icon: <Eye className="h-4 w-4" />,
                            href: `/admin/companies/${company.id}`,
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
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} doanh nghiệp</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={(page) => applyFilters({ page })} />
          </div>
        </>
      )}
    </div>
  );
}
