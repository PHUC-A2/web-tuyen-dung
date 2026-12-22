import { NotFoundView } from '@/components/layout';

/**
 * Trang 404 cho khu vực cổng người dùng (/dashboard, /profile, /applications, ...)
 * — dự phòng khi một khu vực chưa có `not-found.tsx` riêng.
 */
export default function PortalNotFound() {
  return (
    <div className="app-container py-16">
      <NotFoundView
        title="Không tìm thấy trang"
        description="Trang bạn truy cập không tồn tại hoặc bạn không có quyền xem nội dung này."
        primaryAction={{ label: 'Về bảng điều khiển', href: '/dashboard' }}
        secondaryAction={{ label: 'Hồ sơ cá nhân', href: '/profile' }}
      />
    </div>
  );
}
