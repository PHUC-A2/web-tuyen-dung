'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

/** Trạng thái lỗi khi tải danh sách việc làm (T09.1). */
export default function JobsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[jobs] Lỗi tải danh sách việc làm:', error);
  }, [error]);

  return (
    <div className="app-container py-10">
      <Card padding="none">
        <EmptyState
          icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
          title="Không tải được danh sách việc làm"
          description="Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
          action={<Button onClick={reset}>Thử lại</Button>}
        />
      </Card>
    </div>
  );
}
