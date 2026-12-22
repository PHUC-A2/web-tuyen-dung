'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Lock, MoreVertical, ShieldCheck, Unlock, Users } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Dropdown,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  Select,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { USER_ROLES, USER_STATUSES, type UserRole, type UserStatus } from '@/types/enums';
import {
  ADMIN_USER_ROLE_LABELS,
  ADMIN_USER_STATUS_LABELS,
  type AdminUserListItemDto,
  type AdminUserListDto,
  type AdminUserListQuery,
} from '@/types/admin';
import { ADMIN_ROLE_BADGE_VARIANT, formatAdminDate, formatAdminDateTime } from './adminLabels';

const ROLE_OPTIONS = [
  { label: 'Tất cả vai trò', value: '' },
  ...USER_ROLES.map((role) => ({ label: ADMIN_USER_ROLE_LABELS[role], value: role })),
];

const STATUS_OPTIONS = [
  { label: 'Tất cả trạng thái', value: '' },
  ...USER_STATUSES.map((status) => ({ label: ADMIN_USER_STATUS_LABELS[status], value: status })),
];

type LockAction = 'lock' | 'unlock';

/**
 * Bảng quản trị tài khoản người dùng (T17.1 / UC20):
 * lọc theo vai trò & trạng thái, tìm kiếm, phân trang và khóa/mở khóa tài khoản.
 */
export function AdminUserListSection({ initial, query }: { initial: AdminUserListDto; query: AdminUserListQuery }) {
  const router = useRouter();
  const toast = useToast();
  const [keyword, setKeyword] = useState(query.keyword ?? '');
  const [target, setTarget] = useState<{ user: AdminUserListItemDto; action: LockAction } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function applyFilters(patch: { role?: string; status?: string; keyword?: string; page?: number }) {
    const params = new URLSearchParams();
    const role = patch.role !== undefined ? patch.role : query.role ?? '';
    const status = patch.status !== undefined ? patch.status : query.status ?? '';
    const kw = patch.keyword !== undefined ? patch.keyword : query.keyword ?? '';
    const page = patch.page ?? 1;

    if (role) params.set('role', role);
    if (status) params.set('status', status);
    if (kw) params.set('keyword', kw);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.push(qs ? `/admin/users?${qs}` : '/admin/users');
  }

  async function handleConfirm() {
    if (!target) return;
    setIsSubmitting(true);
    try {
      await apiRequest(`/api/admin/users/${target.user.id}/${target.action}`, { method: 'POST' });
      toast.success(
        target.action === 'lock' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản',
        target.action === 'lock'
          ? 'Toàn bộ phiên đăng nhập của tài khoản đã bị thu hồi.'
          : 'Người dùng có thể đăng nhập trở lại.',
      );
      setTarget(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Thao tác thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Quản lý tài khoản người dùng</h2>
        <p className="text-body-sm text-text-secondary">
          Tìm kiếm, lọc theo vai trò & trạng thái và khóa/mở khóa tài khoản sinh viên, nhà tuyển dụng.
        </p>
      </div>

      <Card padding="md" className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-1 flex-col gap-4 sm:flex-row">
          <Select
            label="Vai trò"
            value={query.role ?? ''}
            options={ROLE_OPTIONS}
            onChange={(event) => applyFilters({ role: event.target.value })}
            containerClassName="sm:w-48"
          />
          <Select
            label="Trạng thái"
            value={query.status ?? ''}
            options={STATUS_OPTIONS}
            onChange={(event) => applyFilters({ status: event.target.value })}
            containerClassName="sm:w-48"
          />
        </div>
        <SearchInput
          value={keyword}
          onValueChange={setKeyword}
          onSearch={(value) => applyFilters({ keyword: value })}
          placeholder="Tìm theo họ tên hoặc email..."
          containerClassName="w-full lg:max-w-sm"
        />
      </Card>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden="true" />}
            title="Không có tài khoản phù hợp"
            description="Hãy thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm."
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Người dùng</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead>Đăng nhập gần nhất</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((user) => (
                  <motion.tr
                    key={user.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className="transition-colors duration-150 ease-out hover:bg-surface-hover"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar src={user.avatarUrl} name={user.fullName} size="sm" />
                        <div className="flex min-w-0 flex-col">
                          <Link
                            href={`/admin/users/${user.id}`}
                            className="truncate font-medium text-text-primary hover:text-primary-700"
                          >
                            {user.fullName}
                          </Link>
                          <span className="truncate text-body-sm text-text-tertiary">{user.email}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={ADMIN_ROLE_BADGE_VARIANT[user.role as UserRole]}>
                        {ADMIN_USER_ROLE_LABELS[user.role]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={user.status} label={ADMIN_USER_STATUS_LABELS[user.status as UserStatus]} />
                    </TableCell>
                    <TableCell className="text-text-secondary">{formatAdminDate(user.createdAt)}</TableCell>
                    <TableCell className="text-text-secondary">{formatAdminDateTime(user.lastLoginAt)}</TableCell>
                    <TableCell className="text-right">
                      <Dropdown
                        align="right"
                        trigger={
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-muted transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text-secondary">
                            <MoreVertical className="h-[18px] w-[18px]" aria-hidden="true" />
                          </span>
                        }
                        items={[
                          { key: 'view', label: 'Xem chi tiết', icon: <Eye className="h-4 w-4" />, href: `/admin/users/${user.id}` },
                          user.status === 'LOCKED'
                            ? {
                                key: 'unlock',
                                label: 'Mở khóa tài khoản',
                                icon: <Unlock className="h-4 w-4" />,
                                onClick: () => setTarget({ user, action: 'unlock' }),
                              }
                            : {
                                key: 'lock',
                                label: 'Khóa tài khoản',
                                icon: <Lock className="h-4 w-4" />,
                                danger: true,
                                disabled: user.status === 'DISABLED',
                                onClick: () => setTarget({ user, action: 'lock' }),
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
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} tài khoản</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={(page) => applyFilters({ page })} />
          </div>
        </>
      )}

      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target?.action === 'lock' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
        description={
          target?.action === 'lock'
            ? 'Tài khoản sẽ bị chuyển sang trạng thái LOCKED và toàn bộ phiên đăng nhập bị thu hồi.'
            : 'Tài khoản sẽ được chuyển về trạng thái ACTIVE và có thể đăng nhập trở lại.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant={target?.action === 'lock' ? 'danger' : 'primary'}
              isLoading={isSubmitting}
              onClick={handleConfirm}
            >
              {target?.action === 'lock' ? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          {target?.action === 'lock' ? 'Bạn chắc chắn muốn khóa tài khoản ' : 'Bạn muốn mở khóa tài khoản '}
          <span className="font-semibold text-text-primary">{target?.user.fullName}</span> (
          {target?.user.email})?
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-body-sm text-text-tertiary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Thao tác này được ghi vào nhật ký quản trị.
        </p>
      </Modal>
    </div>
  );
}
