'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Flag,
  Mail,
  ShieldX,
  User,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Badge,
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
import type { AdminReportDecision, AdminReportDetailDto } from '@/types/report';
import { REPORT_STATUS_LABELS, REPORT_TARGET_TYPE_LABELS, formatAdminDateTime } from './adminLabels';

/** Một dòng thông tin nhãn – giá trị trong chi tiết báo cáo. */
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

const DECISION_TITLE: Record<AdminReportDecision, string> = {
  RESOLVED: 'Xác nhận vi phạm',
  REJECTED: 'Bác bỏ báo cáo',
};

const DECISION_DESCRIPTION: Record<AdminReportDecision, string> = {
  RESOLVED: 'Báo cáo được xác nhận là vi phạm và sẽ được đánh dấu đã xử lý.',
  REJECTED: 'Báo cáo được đánh giá là không có vi phạm và sẽ bị bác bỏ.',
};

/** Chi tiết & xử lý báo cáo vi phạm (T19.2 / UC25). */
export function AdminReportDetailSection({ report }: { report: AdminReportDetailDto }) {
  const router = useRouter();
  const toast = useToast();
  const [decision, setDecision] = useState<AdminReportDecision | null>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isHandled = report.status === 'RESOLVED' || report.status === 'REJECTED';

  function closeModal() {
    setDecision(null);
    setNote('');
    setNoteError(undefined);
  }

  async function handleConfirm() {
    if (!decision) return;
    if (!note.trim()) {
      setNoteError('Vui lòng nhập ghi chú xử lý báo cáo.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest(`/api/admin/reports/${report.id}`, {
        method: 'PUT',
        body: { decision, resolutionNote: note },
      });
      toast.success(
        decision === 'RESOLVED' ? 'Đã xác nhận vi phạm' : 'Đã bác bỏ báo cáo',
        'Kết quả xử lý đã được lưu lại.',
      );
      closeModal();
      router.refresh();
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
      if (error instanceof ApiRequestError && error.fields?.resolutionNote) {
        setNoteError(error.fields.resolutionNote);
      }
      if (error instanceof ApiRequestError && error.status === 409) {
        closeModal();
        router.refresh();
      }
      toast.error('Thao tác thất bại', message);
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
        items={[
          { label: 'Báo cáo vi phạm', href: '/admin/reports' },
          { label: `Báo cáo #${report.id}` },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-error-bg text-error">
            <Flag className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-h3 font-semibold text-text-primary">Báo cáo #{report.id}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={report.status} label={REPORT_STATUS_LABELS[report.status]} />
              <Badge variant="neutral">{REPORT_TARGET_TYPE_LABELS[report.targetType]}</Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/admin/reports')}
          >
            Danh sách
          </Button>
          {!isHandled ? (
            <>
              <Button
                variant="outline"
                leftIcon={<ShieldX className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setDecision('REJECTED')}
              >
                Bác bỏ
              </Button>
              <Button
                variant="danger"
                leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setDecision('RESOLVED')}
              >
                Xác nhận vi phạm
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {isHandled ? (
        <Card padding="md" className="border-l-4 border-l-primary-600">
          <div className="flex items-start gap-3">
            {report.status === 'RESOLVED' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
            )}
            <div className="flex flex-col gap-1">
              <span className="text-body font-semibold text-text-primary">
                {report.status === 'RESOLVED' ? 'Báo cáo đã được xác nhận vi phạm' : 'Báo cáo đã bị bác bỏ'}
              </span>
              <span className="text-body-sm text-text-secondary">
                Người xử lý: {report.handledByName ?? '—'} · {formatAdminDateTime(report.handledAt)}
              </span>
              {report.resolutionNote ? (
                <span className="mt-1 rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                  Ghi chú xử lý: {report.resolutionNote}
                </span>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader className="mb-4">
            <CardTitle>Nội dung báo cáo</CardTitle>
            <CardDescription>Lý do và mô tả chi tiết do người dùng gửi.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-text-tertiary">Lý do báo cáo</span>
              <p className="rounded-md border border-border-light bg-surface-secondary p-3 text-body text-text-primary">
                {report.reason}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-text-tertiary">Mô tả chi tiết</span>
              <p className="whitespace-pre-line rounded-md border border-border-light bg-surface-secondary p-3 text-body-sm text-text-secondary">
                {report.description && report.description.trim() ? report.description : '—'}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card padding="lg">
            <CardHeader className="mb-4">
              <CardTitle>Đối tượng bị báo cáo</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <InfoRow
                icon={<Flag className="h-4 w-4" aria-hidden="true" />}
                label="Loại đối tượng"
                value={REPORT_TARGET_TYPE_LABELS[report.target.type]}
              />
              <InfoRow
                icon={<User className="h-4 w-4" aria-hidden="true" />}
                label="Tên hiển thị"
                value={report.target.exists ? report.target.label : 'Đối tượng đã bị xóa'}
              />
              <InfoRow
                icon={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
                label="Thông tin phụ"
                value={report.target.subtitle}
              />
              {report.target.href && report.target.exists ? (
                <a
                  href={report.target.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-body-sm font-medium text-primary-700 hover:text-primary-800"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Xem trang công khai
                </a>
              ) : null}
            </CardContent>
          </Card>

          <Card padding="lg">
            <CardHeader className="mb-4">
              <CardTitle>Người báo cáo</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <InfoRow
                icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
                label="Họ tên"
                value={report.reporterName}
              />
              <InfoRow icon={<Mail className="h-4 w-4" aria-hidden="true" />} label="Email" value={report.reporterEmail} />
              <InfoRow
                icon={<Flag className="h-4 w-4" aria-hidden="true" />}
                label="Ngày gửi"
                value={formatAdminDateTime(report.createdAt)}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={decision !== null}
        onClose={closeModal}
        title={decision ? DECISION_TITLE[decision] : ''}
        description={decision ? DECISION_DESCRIPTION[decision] : undefined}
        footer={
          <>
            <Button variant="outline" onClick={closeModal} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant={decision === 'RESOLVED' ? 'danger' : 'primary'}
              isLoading={isSubmitting}
              onClick={handleConfirm}
            >
              {decision === 'RESOLVED' ? 'Xác nhận vi phạm' : 'Bác bỏ báo cáo'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          Ghi chú xử lý sẽ được lưu lại cùng kết quả xử lý báo cáo #{report.id}.
        </p>
        <Textarea
          className="mt-3"
          label="Ghi chú xử lý"
          required
          rows={4}
          value={note}
          error={noteError}
          placeholder="Ví dụ: Đã xác minh nội dung vi phạm và ẩn tin tuyển dụng."
          onChange={(event) => {
            setNote(event.target.value);
            if (noteError) setNoteError(undefined);
          }}
        />
      </Modal>
    </motion.div>
  );
}
