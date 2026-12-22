'use client';

import { useRouter } from 'next/navigation';
import { SearchX } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

/** Trạng thái không tìm thấy tin tuyển dụng (T09.2). */
export default function JobNotFound() {
  const router = useRouter();

  return (
    <div className="app-container py-16">
      <Card padding="none">
        <EmptyState
          icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
          title="Không tìm thấy tin tuyển dụng"
          description="Tin tuyển dụng có thể đã bị đóng, hết hạn hoặc không còn tồn tại."
          action={<Button onClick={() => router.push('/jobs')}>Xem tất cả việc làm</Button>}
        />
      </Card>
    </div>
  );
}
