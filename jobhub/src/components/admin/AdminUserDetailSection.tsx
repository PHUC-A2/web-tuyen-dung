'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Unlock,
  User as UserIcon,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { ADMIN_USER_ROLE_LABELS, ADMIN_USER_STATUS_LABELS, type AdminUserDetailDto } from '@/types/admin';
import { ADMIN_ROLE_BADGE_VARIANT, formatAdminDateTime, VERIFICATION_STATUS_LABELS } from './adminLabels';

type LockAction = 'lock' | 'unlock';

/** Chi tiết & cập nhật tài khoản người dùng (T17.1 / UC20). */
export function AdminUserDetailSection({ user }: { user: AdminUserDetailDto }) {
  const router = useRouter();
  const toast = useToast();
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<LockAction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLocked = user.status === 'LOCKED';

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setErrors({});
    try {
      await apiRequest(`/api/admin/users/${user.id}`, { method: 'PUT', body: { fullName, phone } });
      toast.success('Đã cập nhật tài khoản', 'Thông tin người dùng đã được lưu.');
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields) setErrors(error.fields);
        toast.error('Cập nhật thất bại', error.message);
      } else {
        toast.error('Cập nhật thất bại', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirm() {
    if (!pendingAction) return;
    setIsSubmitting(true);
    try {
      await apiRequest(`/api/admin/users/${user.id}/${pendingAction}`, { method: 'POST' });
      toast.success(
        pendingAction === 'lock' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản',
        pendingAction === 'lock'
          ? 'Toàn bộ phiên đăng nhập của tài khoản đã bị thu hồi.'
          : 'Người dùng có thể đăng nhập trở lại.',
      );
      setPendingAction(null);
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
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.page, ease: EASE_OUT }}
      className="flex flex-col gap-6"
    >
      <Breadcrumb
        items={[{ label: 'Người dùng', href: '/admin/users' }, { label: user.fullName }]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar src={user.avatarUrl} name={user.fullName} size="lg" />
          <div className="flex flex-col gap-1.5">
            <h2 className="text-h3 font-semibold text-text-primary">{user.fullName}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={ADMIN_ROLE_BADGE_VARIANT[user.role]}>{ADMIN_USER_ROLE_LABELS[user.role]}</Badge>
              <StatusBadge status={user.status} label={ADMIN_USER_STATUS_LABELS[user.status]} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/admin/users')}
          >
            Danh sách
          </Button>
          <Button
            variant={isLocked ? 'primary' : 'danger'}
            leftIcon={isLocked ? <Unlock className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
            disabled={user.status === 'DISABLED'}
            onClick={() => setPendingAction(isLocked ? 'unlock' : 'lock')}
          >
            {isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader className="mb-4">
            <CardTitle>Cập nhật thông tin</CardTitle>
            <CardDescription>Chỉ họ tên và số điện thoại được phép cập nhật trực tiếp.</CardDescription>
          </CardHeader>

          <form onSubmit={handleSave} className="flex flex-col gap-4" noValidate>
            <Input
              label="Họ và tên"
              required
              value={fullName}
              error={errors.fullName}
              onChange={(event) => setFullName(event.target.value)}
              leftIcon={<UserIcon className="h-4 w-4" aria-hidden="true" />}
            />
            <Input
              label="Số điện thoại"
              type="tel"
              value={phone}
              error={errors.phone}
              placeholder="Ví dụ: 0912345678"
              onChange={(event) => setPhone(event.target.value)}
              leftIcon={<Phone className="h-4 w-4" aria-hidden="true" />}
            />
            <div className="flex justify-end">
              <Button type="submit" isLoading={isSaving}>
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </Card>

        <Card padding="lg">
          <CardHeader className="mb-4">
            <CardTitle>Thông tin hệ thống</CardTitle>
            <CardDescription>Dữ liệu tài khoản do hệ thống quản lý.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <div className="flex min-w-0 flex-col">
                <span className="text-body-sm text-text-tertiary">Email</span>
                <span className="break-all text-body text-text-primary">{user.email}</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-body-sm text-text-tertiary">Xác thực email</span>
                <span className="text-body text-text-primary">{formatAdminDateTime(user.emailVerifiedAt)}</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-body-sm text-text-tertiary">Ngày tạo tài khoản</span>
                <span className="text-body text-text-primary">{formatAdminDateTime(user.createdAt)}</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-body-sm text-text-tertiary">Đăng nhập gần nhất</span>
                <span className="text-body text-text-primary">{formatAdminDateTime(user.lastLoginAt)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {user.company ? (
        <Card padding="lg">
          <CardHeader className="mb-4 flex-row items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary-50 text-primary-700">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-0.5">
                <CardTitle>{user.company.name}</CardTitle>
                <CardDescription>Hồ sơ doanh nghiệp gắn với tài khoản này.</CardDescription>
              </div>
            </div>
            <StatusBadge
              status={user.company.verificationStatus}
              label={VERIFICATION_STATUS_LABELS[user.company.verificationStatus]}
            />
          </CardHeader>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/admin/companies/${user.company?.id}`)}
          >
            Xem hồ sơ doanh nghiệp
          </Button>
        </Card>
      ) : null}

      <Modal
        open={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        title={pendingAction === 'lock' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
        description={
          pendingAction === 'lock'
            ? 'Tài khoản sẽ bị chuyển sang trạng thái LOCKED và toàn bộ phiên đăng nhập bị thu hồi.'
            : 'Tài khoản sẽ được chuyển về trạng thái ACTIVE và có thể đăng nhập trở lại.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingAction(null)} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant={pendingAction === 'lock' ? 'danger' : 'primary'}
              isLoading={isSubmitting}
              onClick={handleConfirm}
            >
              {pendingAction === 'lock' ? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          {pendingAction === 'lock' ? 'Bạn chắc chắn muốn khóa tài khoản ' : 'Bạn muốn mở khóa tài khoản '}
          <span className="font-semibold text-text-primary">{user.fullName}</span> ({user.email})?
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-body-sm text-text-tertiary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Thao tác này được ghi vào nhật ký quản trị.
        </p>
      </Modal>
    </motion.div>
  );
}
