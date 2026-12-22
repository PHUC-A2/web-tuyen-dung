'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

/** Trạng thái lỗi khi tải danh sách tin tuyển dụng (T08.3). */
export default function CompanyJobsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[company-jobs] Lỗi tải danh sách tin tuyển dụng:', error);
  }, [error]);

  return (
    <Card padding="none">
      <EmptyState
        icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
        title="Không tải được danh sách tin tuyển dụng"
        description="Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
        action={<Button onClick={reset}>Thử lại</Button>}
      />
    </Card>
  );
}
