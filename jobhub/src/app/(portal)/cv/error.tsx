'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

/** Trạng thái lỗi khi tải dữ liệu CV (T06). */
export default function ResumesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[cv] Lỗi tải dữ liệu CV:', error);
  }, [error]);

  return (
    <Card padding="none">
      <EmptyState
        icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
        title="Không tải được dữ liệu CV"
        description="Đã xảy ra lỗi khi tải danh sách CV. Vui lòng thử lại."
        action={<Button onClick={reset}>Thử lại</Button>}
      />
    </Card>
  );
}
