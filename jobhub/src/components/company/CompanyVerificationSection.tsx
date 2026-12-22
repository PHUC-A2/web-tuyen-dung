'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { BadgeCheck, CircleAlert, Clock, ShieldCheck, Send } from 'lucide-react';
import { Button, Card, EmptyState, StatusBadge, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import type { CompanyDto } from '@/types/company';

/** Danh sách bước trạng thái xác minh hiển thị cho nhà tuyển dụng. */
const STEPS = [
  { key: 'PENDING', label: 'Chờ xử lý' },
  { key: 'VERIFIED', label: 'Đã xác minh' },
] as const;

/** Gửi & theo dõi trạng thái xác minh doanh nghiệp (T07.2 / UC07). */
export function CompanyVerificationSection({ initial }: { initial: CompanyDto | null }) {
  const router = useRouter();
  const toast = useToast();
  const [company, setCompany] = useState<CompanyDto | null>(initial);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    setIsSubmitting(true);
    try {
      const updated = await apiRequest<CompanyDto>('/api/company/verification', { method: 'POST' });
      setCompany(updated);
      toast.success('Đã gửi yêu cầu xác minh', 'Yêu cầu của bạn đang chờ ban quản trị xử lý.');
    } catch (error) {
      toast.error(
        'Không gửi được yêu cầu',
        error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!company) {
    return (
      <Card padding="none">
        <EmptyState
          icon={<BadgeCheck className="h-6 w-6" aria-hidden="true" />}
          title="Chưa có hồ sơ doanh nghiệp"
          description="Bạn cần tạo hồ sơ doanh nghiệp trước khi gửi yêu cầu xác minh."
          action={<Button onClick={() => router.push('/company')}>Tạo hồ sơ doanh nghiệp</Button>}
        />
      </Card>
    );
  }

  const status = company.verificationStatus;

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-h4 font-semibold text-text-primary">Trạng thái xác minh</h2>
            <p className="text-body-sm text-text-secondary">
              Doanh nghiệp đã xác minh sẽ được ưu tiên hiển thị và có thể sử dụng đầy đủ chức năng đăng tin.
            </p>
          </div>
          <StatusBadge status={status} />
        </div>

        <ol className="flex flex-wrap items-center gap-2">
          {STEPS.map((step, index) => {
            const done = status === 'VERIFIED' ? index <= 1 : index === 0;
            const failed = status === 'REJECTED' && index === 1;
            return (
              <li key={step.key} className="flex items-center gap-2">
                <span
                  className={
                    failed
                      ? 'inline-flex h-6 w-6 items-center justify-center rounded-full bg-error-bg text-caption font-semibold text-error'
                      : done
                        ? 'inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-caption font-semibold text-text-inverse'
                        : 'inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-secondary text-caption font-semibold text-text-tertiary'
                  }
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className={done ? 'text-body-sm font-medium text-primary-700' : 'text-body-sm text-text-tertiary'}>
                  {step.label}
                </span>
                {index < STEPS.length - 1 ? <span className="mx-1 h-px w-6 bg-border" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ol>

        <motion.div
          key={status}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.page, ease: EASE_OUT }}
          className="flex flex-col gap-4"
        >
          {status === 'VERIFIED' ? (
            <div className="flex items-start gap-3 rounded-md border border-success/30 bg-success-bg p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="text-body-sm font-semibold text-success">Hồ sơ đã được xác minh</p>
                <p className="text-body-sm text-text-secondary">
                  {company.verifiedAt
                    ? `Xác minh ngày ${new Date(company.verifiedAt).toLocaleDateString('vi-VN')}.`
                    : 'Hồ sơ doanh nghiệp của bạn đã được ban quản trị xác minh.'}
                </p>
              </div>
            </div>
          ) : status === 'REJECTED' ? (
            <div className="flex items-start gap-3 rounded-md border border-error/30 bg-error-bg p-4">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="text-body-sm font-semibold text-error">Yêu cầu xác minh bị từ chối</p>
                <p className="text-body-sm text-text-secondary">
                  {company.rejectionReason ?? 'Vui lòng kiểm tra lại thông tin và gửi yêu cầu xác minh mới.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-md border border-warning/30 bg-warning-bg p-4">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="text-body-sm font-semibold text-warning">Đang chờ xử lý</p>
                <p className="text-body-sm text-text-secondary">
                  Yêu cầu xác minh của bạn đã được gửi và đang chờ ban quản trị xem xét.
                </p>
              </div>
            </div>
          )}

          {status !== 'VERIFIED' ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                isLoading={isSubmitting}
                leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                onClick={handleSubmit}
              >
                {status === 'REJECTED' ? 'Gửi lại yêu cầu xác minh' : 'Gửi yêu cầu xác minh'}
              </Button>
              <span className="text-body-sm text-text-tertiary">
                Trạng thái VERIFIED chỉ do ban quản trị thiết lập.
              </span>
            </div>
          ) : null}
        </motion.div>
      </Card>
    </div>
  );
}
