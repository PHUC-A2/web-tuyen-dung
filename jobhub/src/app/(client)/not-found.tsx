import { NotFoundView } from '@/components/layout';

/** Trang 404 cho khu vực công khai (có Header/Footer). */
export default function ClientNotFound() {
  return (
    <div className="app-container py-16">
      <NotFoundView
        title="Không tìm thấy nội dung"
        description="Trang hoặc việc làm bạn tìm không tồn tại, đã bị đóng hoặc hết hạn."
        primaryAction={{ label: 'Về trang chủ', href: '/' }}
        secondaryAction={{ label: 'Tìm việc làm', href: '/jobs' }}
      />
    </div>
  );
}
