'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  FileText,
  Globe,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Breadcrumb,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
  StatusBadge,
  Textarea,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import {
  ADMIN_COMPANY_STATUS_LABELS,
  type AdminCompanyDecision,
  type AdminCompanyDetailDto,
} from '@/types/admin';
import { formatAdminDateTime, VERIFICATION_STATUS_LABELS } from './adminLabels';

type LockAction = 'lock' | 'unlock';

/** Một dòng thông tin nhãn – giá trị trong hồ sơ doanh nghiệp. */
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex text-text-muted">{icon}</span>
      <div className="flex min-w-0 flex-col">
        <span className="text-body-sm text-text-tertiary">{label}</span>
        <span className="break-words text-body text-text-primary">{value && value.trim() ? value : '—'}</span>
      </div>
    </div>
  );
}

/** Chi tiết & xác minh hồ sơ doanh nghiệp (T17.2 / UC21). */
export function AdminCompanyDetailSection({ company }: { company: AdminCompanyDetailDto }) {
  const router = useRouter();
  const toast = useToast();
  const [decision, setDecision] = useState<AdminCompanyDecision | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingLockAction, setPendingLockAction] = useState<LockAction | null>(null);
  const [isLocking, setIsLocking] = useState(false);

  const isPending = company.verificationStatus === 'PENDING';
  const isRejected = company.verificationStatus === 'REJECTED';
  const isVerified = company.verificationStatus === 'VERIFIED';
  const isLocked = company.status === 'LOCKED';

  function closeModal() {
    setDecision(null);
    setReason('');
    setReasonError(undefined);
  }

  async function handleConfirm() {
    if (!decision) return;
    if (decision === 'REJECTED' && !reason.trim()) {
      setReasonError('Vui lòng nhập lý do từ chối xác minh.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest(`/api/admin/companies/${company.id}/verify`, {
        method: 'POST',
        body: { decision, rejectionReason: decision === 'REJECTED' ? reason : null },
      });
      toast.success(
        decision === 'VERIFIED' ? 'Đã duyệt xác minh doanh nghiệp' : 'Đã từ chối xác minh doanh nghiệp',
        'Nhà tuyển dụng đã được thông báo về kết quả xác minh.',
      );
      closeModal();
      router.refresh();
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
      if (error instanceof ApiRequestError && error.fields?.rejectionReason) {
        setReasonError(error.fields.rejectionReason);
      }
      toast.error('Thao tác thất bại', message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLockConfirm() {
    if (!pendingLockAction) return;
    setIsLocking(true);
    try {
      await apiRequest(`/api/admin/companies/${company.id}/${pendingLockAction}`, { method: 'POST' });
      toast.success(
        pendingLockAction === 'lock' ? 'Đã khóa doanh nghiệp' : 'Đã mở khóa doanh nghiệp',
        pendingLockAction === 'lock'
          ? 'Mọi hoạt động liên quan đến doanh nghiệp đã tạm dừng và tin tuyển dụng bị ẩn khỏi trang công khai.'
          : 'Doanh nghiệp có thể tiếp tục hoạt động bình thường.',
      );
      setPendingLockAction(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Thao tác thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsLocking(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.page, ease: EASE_OUT }}
      className="flex flex-col gap-6"
    >
      <Breadcrumb items={[{ label: 'Doanh nghiệp', href: '/admin/companies' }, { label: company.name }]} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-h3 font-semibold text-text-primary">{company.name}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={company.verificationStatus}
                label={VERIFICATION_STATUS_LABELS[company.verificationStatus]}
              />
              {isLocked ? (
                <StatusBadge status={company.status} label={ADMIN_COMPANY_STATUS_LABELS[company.status]} />
              ) : null}
              <span className="text-body-sm text-text-tertiary">
                Chủ sở hữu: {company.ownerName ?? '—'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/admin/companies')}
          >
            Danh sách
          </Button>
          {!isVerified ? (
            <>
              {isPending ? (
                <Button
                  variant="danger"
                  leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setDecision('REJECTED')}
                >
                  Từ chối
                </Button>
              ) : null}
              <Button
                leftIcon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setDecision('VERIFIED')}
              >
                {isRejected ? 'Duyệt lại' : 'Duyệt xác minh'}
              </Button>
            </>
          ) : null}
          <Button
            variant={isLocked ? 'primary' : 'danger'}
            leftIcon={
              isLocked ? (
                <Unlock className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )
            }
            onClick={() => setPendingLockAction(isLocked ? 'unlock' : 'lock')}
          >
            {isLocked ? 'Mở khóa doanh nghiệp' : 'Khóa doanh nghiệp'}
          </Button>
        </div>
      </div>

      {isVerified || isRejected ? (
        <Card padding="md" className="border-l-4 border-l-primary-600">
          <div className="flex items-start gap-3">
            {isVerified ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
            )}
            <div className="flex flex-col gap-1">
              <span className="text-body font-semibold text-text-primary">
                {isVerified ? 'Hồ sơ đã được xác minh' : 'Hồ sơ đã bị từ chối'}
              </span>
              <span className="text-body-sm text-text-secondary">
                Thời điểm: {formatAdminDateTime(company.verifiedAt)}
              </span>
              {isRejected && company.rejectionReason ? (
                <span className="mt-1 rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                  Lý do từ chối: {company.rejectionReason}
                </span>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader className="mb-4">
            <CardTitle>Thông tin doanh nghiệp</CardTitle>
            <CardDescription>Dữ liệu nhà tuyển dụng cung cấp khi đăng ký xác minh.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoRow
              icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
              label="Lĩnh vực"
              value={company.industryName}
            />
            <InfoRow
              icon={<FileText className="h-4 w-4" aria-hidden="true" />}
              label="Mã số thuế"
              value={company.taxCode}
            />
            <InfoRow icon={<Mail className="h-4 w-4" aria-hidden="true" />} label="Email" value={company.email} />
            <InfoRow icon={<Phone className="h-4 w-4" aria-hidden="true" />} label="Điện thoại" value={company.phone} />
            <InfoRow icon={<Globe className="h-4 w-4" aria-hidden="true" />} label="Website" value={company.website} />
            <InfoRow
              icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
              label="Tỉnh/Thành phố"
              value={company.province}
            />
            <div className="sm:col-span-2">
              <InfoRow
                icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                label="Địa chỉ"
                value={company.address}
              />
            </div>
            <div className="sm:col-span-2">
              <span className="text-body-sm text-text-tertiary">Mô tả</span>
              <p className="mt-1 whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                {company.description && company.description.trim() ? company.description : '—'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card padding="lg">
          <CardHeader className="mb-4">
            <CardTitle>Người sở hữu & hồ sơ</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <InfoRow
              icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              label="Họ tên"
              value={company.ownerName}
            />
            <InfoRow icon={<Mail className="h-4 w-4" aria-hidden="true" />} label="Email" value={company.ownerEmail} />
            <InfoRow
              icon={<FileText className="h-4 w-4" aria-hidden="true" />}
              label="Định danh hồ sơ"
              value={company.slug}
            />
            <InfoRow
              icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              label="Ngày gửi hồ sơ"
              value={formatAdminDateTime(company.createdAt)}
            />
          </CardContent>
        </Card>
      </div>

      <Modal
        open={decision !== null}
        onClose={closeModal}
        title={decision === 'REJECTED' ? 'Từ chối xác minh doanh nghiệp' : 'Duyệt xác minh doanh nghiệp'}
        description={
          decision === 'REJECTED'
            ? 'Nhà tuyển dụng sẽ nhận thông báo kèm lý do từ chối.'
            : 'Doanh nghiệp sẽ được đánh dấu đã xác minh và nhận thông báo kết quả.'
        }
        footer={
          <>
            <Button variant="outline" onClick={closeModal} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant={decision === 'REJECTED' ? 'danger' : 'primary'}
              isLoading={isSubmitting}
              onClick={handleConfirm}
            >
              {decision === 'REJECTED' ? 'Xác nhận từ chối' : 'Xác nhận duyệt'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          {decision === 'REJECTED' ? 'Bạn muốn từ chối xác minh hồ sơ ' : 'Bạn muốn duyệt xác minh hồ sơ '}
          <span className="font-semibold text-text-primary">{company.name}</span>?
        </p>
        {decision === 'REJECTED' ? (
          <Textarea
            className="mt-3"
            label="Lý do từ chối"
            required
            rows={4}
            value={reason}
            error={reasonError}
            placeholder="Ví dụ: Thông tin mã số thuế không khớp với đăng ký doanh nghiệp."
            onChange={(event) => {
              setReason(event.target.value);
              if (reasonError) setReasonError(undefined);
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={pendingLockAction !== null}
        onClose={() => setPendingLockAction(null)}
        title={pendingLockAction === 'lock' ? 'Khóa doanh nghiệp' : 'Mở khóa doanh nghiệp'}
        description={
          pendingLockAction === 'lock'
            ? 'Doanh nghiệp sẽ bị chuyển sang trạng thái LOCKED và mọi hoạt động liên quan tạm dừng.'
            : 'Doanh nghiệp sẽ được chuyển về trạng thái ACTIVE và hoạt động trở lại bình thường.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingLockAction(null)} disabled={isLocking}>
              Hủy
            </Button>
            <Button
              variant={pendingLockAction === 'lock' ? 'danger' : 'primary'}
              isLoading={isLocking}
              onClick={handleLockConfirm}
            >
              {pendingLockAction === 'lock' ? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          {pendingLockAction === 'lock' ? 'Bạn chắc chắn muốn khóa doanh nghiệp ' : 'Bạn muốn mở khóa doanh nghiệp '}
          <span className="font-semibold text-text-primary">{company.name}</span>?
        </p>
        {pendingLockAction === 'lock' ? (
          <p className="mt-2 rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
            Khi bị khóa, các tin tuyển dụng của doanh nghiệp sẽ bị ẩn khỏi trang công khai và nhà tuyển dụng
            không thể quản lý tin, ứng tuyển, lời mời hay hồ sơ đã lưu.
          </p>
        ) : null}
        <p className="mt-2 inline-flex items-center gap-1.5 text-body-sm text-text-tertiary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Thao tác này được ghi vào nhật ký quản trị.
        </p>
      </Modal>
    </motion.div>
  );
}
