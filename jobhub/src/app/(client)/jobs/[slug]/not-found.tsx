import { NotFoundView } from '@/components/layout';

/** Trang 404 cho chi tiết tin tuyển dụng (T09.2). */
export default function JobNotFound() {
  return (
    <div className="app-container py-16">
      <NotFoundView
        title="Không tìm thấy tin tuyển dụng"
        description="Tin tuyển dụng có thể đã bị đóng, hết hạn hoặc không còn tồn tại."
        primaryAction={{ label: 'Xem tất cả việc làm', href: '/jobs' }}
        secondaryAction={{ label: 'Về trang chủ', href: '/' }}
      />
    </div>
  );
}
