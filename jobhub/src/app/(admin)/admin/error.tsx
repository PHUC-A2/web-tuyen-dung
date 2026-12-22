'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

/** Trạng thái lỗi chung cho khu vực quản trị (T20.3). */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[admin] Lỗi tải dữ liệu quản trị:', error);
  }, [error]);

  return (
    <Card padding="none">
      <EmptyState
        icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
        title="Không tải được dữ liệu quản trị"
        description="Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
        action={<Button onClick={reset}>Thử lại</Button>}
      />
    </Card>
  );
}
