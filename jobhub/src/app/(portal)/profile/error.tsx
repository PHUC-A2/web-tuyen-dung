'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

/** Trạng thái lỗi khi tải dữ liệu hồ sơ (T04/T05). */
export default function ProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[profile] Lỗi tải hồ sơ:', error);
  }, [error]);

  return (
    <Card padding="none">
      <EmptyState
        icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
        title="Không tải được dữ liệu hồ sơ"
        description="Đã xảy ra lỗi khi tải hồ sơ. Vui lòng thử lại."
        action={<Button onClick={reset}>Thử lại</Button>}
      />
    </Card>
  );
}
