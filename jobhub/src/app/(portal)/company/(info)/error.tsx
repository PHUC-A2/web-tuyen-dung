'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

/** Trạng thái lỗi khi tải hồ sơ doanh nghiệp (T07). */
export default function CompanyError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[company] Lỗi tải hồ sơ doanh nghiệp:', error);
  }, [error]);

  return (
    <Card padding="none">
      <EmptyState
        icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
        title="Không tải được hồ sơ doanh nghiệp"
        description="Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
        action={<Button onClick={reset}>Thử lại</Button>}
      />
    </Card>
  );
}
