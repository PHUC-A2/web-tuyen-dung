'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, RotateCcw, ScrollText, Search } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { DURATION, EASE_OUT } from '@/lib/motion';
import type {
  AdminAuditLogListItemDto,
  AdminAuditLogListDto,
  AdminAuditLogListQuery,
} from '@/types/adminAuditLog';
import { formatAdminDateTime, formatAuditAction, formatAuditEntityType } from './adminLabels';

const ALL = 'ALL';

/** Định dạng `YYYY-MM-DD` → `dd/mm/yyyy hh:mm` (dùng cho nhãn khoảng thời gian). */
function formatDayLabel(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

function formatJson(value: Record<string, unknown> | null): string {
  if (!value) return '—';
  return JSON.stringify(value, null, 2);
}

/**
 * Nhật ký hệ thống (T20.2 / UC26, BR13): tra cứu nhật ký thao tác quan trọng theo
 * người thực hiện, hành động, đối tượng và khoảng thời gian; xem giá trị cũ/mới.
 */
export function AdminAuditLogListSection({
  initial,
  query,
}: {
  initial: AdminAuditLogListDto;
  query: AdminAuditLogListQuery;
}) {
  const router = useRouter();
  const [action, setAction] = useState(query.action ?? ALL);
  const [entityType, setEntityType] = useState(query.entityType ?? ALL);
  const [userId, setUserId] = useState(query.userId ? String(query.userId) : ALL);
  const [from, setFrom] = useState(query.from ?? '');
  const [to, setTo] = useState(query.to ?? '');
  const [selected, setSelected] = useState<AdminAuditLogListItemDto | null>(null);

  const actionOptions = useMemo(
    () => [
      { value: ALL, label: 'Mọi hành động' },
      ...initial.filters.actions.map((value) => ({ value, label: formatAuditAction(value) })),
    ],
    [initial.filters.actions],
  );

  const entityOptions = useMemo(
    () => [
      { value: ALL, label: 'Mọi đối tượng' },
      ...initial.filters.entityTypes.map((value) => ({ value, label: formatAuditEntityType(value) })),
    ],
    [initial.filters.entityTypes],
  );

  const actorOptions = useMemo(
    () => [
      { value: ALL, label: 'Mọi người thực hiện' },
      ...initial.filters.actors.map((actor) => ({ value: String(actor.id), label: `${actor.fullName} (${actor.email})` })),
    ],
    [initial.filters.actors],
  );

  function applyFilters(patch: {
    action?: string;
    entityType?: string;
    userId?: string;
    from?: string;
    to?: string;
    page?: number;
  }) {
    const nextAction = patch.action ?? action;
    const nextEntityType = patch.entityType ?? entityType;
    const nextUserId = patch.userId ?? userId;
    const nextFrom = patch.from ?? from;
    const nextTo = patch.to ?? to;
    const page = patch.page ?? 1;

    const params = new URLSearchParams();
    if (nextAction !== ALL) params.set('action', nextAction);
    if (nextEntityType !== ALL) params.set('entityType', nextEntityType);
    if (nextUserId !== ALL) params.set('userId', nextUserId);
    if (nextFrom) params.set('from', nextFrom);
    if (nextTo) params.set('to', nextTo);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.push(qs ? `/admin/audit-logs?${qs}` : '/admin/audit-logs');
  }

  function resetFilters() {
    setAction(ALL);
    setEntityType(ALL);
    setUserId(ALL);
    setFrom('');
    setTo('');
    router.push('/admin/audit-logs');
  }

  const hasFilters = action !== ALL || entityType !== ALL || userId !== ALL || Boolean(from) || Boolean(to);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Nhật ký hệ thống</h2>
        <p className="text-body-sm text-text-secondary">
          Tra cứu thao tác quan trọng trên hệ thống kèm người thực hiện, đối tượng và thời điểm.
        </p>
      </div>

      <Card padding="md" className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Select
            label="Hành động"
            value={action}
            options={actionOptions}
            onChange={(event) => setAction(event.target.value)}
          />
          <Select
            label="Đối tượng"
            value={entityType}
            options={entityOptions}
            onChange={(event) => setEntityType(event.target.value)}
          />
          <Select
            label="Người thực hiện"
            value={userId}
            options={actorOptions}
            onChange={(event) => setUserId(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            type="date"
            label="Từ ngày"
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
            containerClassName="sm:max-w-[200px]"
          />
          <Input
            type="date"
            label="Đến ngày"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
            containerClassName="sm:max-w-[200px]"
          />
          <div className="flex items-center gap-2">
            <Button
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              disabled={Boolean(from && to && from > to)}
              onClick={() => applyFilters({})}
            >
              Lọc nhật ký
            </Button>
            <Button
              variant="ghost"
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              disabled={!hasFilters}
              onClick={resetFilters}
            >
              Đặt lại
            </Button>
          </div>
        </div>
        {from && to ? (
          <p className="text-body-sm text-text-tertiary">
            Đang xem nhật ký từ {formatDayLabel(from)} đến {formatDayLabel(to)}.
          </p>
        ) : null}
      </Card>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<ScrollText className="h-6 w-6" aria-hidden="true" />}
            title="Không có nhật ký phù hợp"
            description="Hãy thử điều chỉnh bộ lọc hành động, đối tượng hoặc khoảng thời gian."
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thời điểm</TableHead>
                <TableHead>Người thực hiện</TableHead>
                <TableHead>Hành động</TableHead>
                <TableHead>Đối tượng</TableHead>
                <TableHead>Địa chỉ IP</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((log) => (
                  <motion.tr
                    key={log.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className="transition-colors duration-150 ease-out hover:bg-surface-hover"
                  >
                    <TableCell className="whitespace-nowrap text-text-secondary">
                      {formatAdminDateTime(log.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-text-primary">{log.userName ?? 'Hệ thống'}</span>
                        <span className="text-body-sm text-text-tertiary">{log.userEmail ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-text-primary">{formatAuditAction(log.action)}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant="neutral">{formatAuditEntityType(log.entityType)}</Badge>
                        {log.entityId ? <span className="text-body-sm text-text-tertiary">#{log.entityId}</span> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-text-secondary">{log.ipAddress ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => setSelected(log)}
                      >
                        Chi tiết
                      </Button>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>

          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} bản ghi</p>
            <Pagination
              page={initial.page}
              totalPages={initial.totalPages}
              onChange={(page) => applyFilters({ page })}
            />
          </div>
        </>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title="Chi tiết nhật ký"
        description={selected ? formatAdminDateTime(selected.createdAt) : undefined}
        size="lg"
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-0.5">
                <dt className="text-caption text-text-tertiary">Người thực hiện</dt>
                <dd className="text-text-primary">
                  {selected.userName ?? 'Hệ thống'}
                  {selected.userEmail ? ` · ${selected.userEmail}` : ''}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-caption text-text-tertiary">Hành động</dt>
                <dd className="text-text-primary">{formatAuditAction(selected.action)}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-caption text-text-tertiary">Đối tượng</dt>
                <dd className="text-text-primary">
                  {formatAuditEntityType(selected.entityType)}
                  {selected.entityId ? ` #${selected.entityId}` : ''}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-caption text-text-tertiary">Địa chỉ IP</dt>
                <dd className="text-text-primary">{selected.ipAddress ?? '—'}</dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <p className="text-body-sm font-medium text-text-secondary">Giá trị cũ</p>
                <pre className="max-h-60 overflow-auto rounded-md border border-border-light bg-surface-secondary p-3 text-caption text-text-secondary">
                  {formatJson(selected.oldValues)}
                </pre>
              </div>
              <div className="flex flex-col gap-1.5">
                <p className="text-body-sm font-medium text-text-secondary">Giá trị mới</p>
                <pre className="max-h-60 overflow-auto rounded-md border border-border-light bg-surface-secondary p-3 text-caption text-text-secondary">
                  {formatJson(selected.newValues)}
                </pre>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
