import { NotFoundView } from '@/components/layout';

/** Trang 404 trong khu vực quản trị (hiển thị trong khung Admin). */
export default function AdminNotFound() {
  return (
    <NotFoundView
      title="Không tìm thấy mục quản trị"
      description="Mục bạn truy cập không tồn tại hoặc đã bị xóa khỏi hệ thống."
      primaryAction={{ label: 'Về tổng quan quản trị', href: '/admin' }}
      secondaryAction={{ label: 'Xem doanh nghiệp', href: '/admin/companies' }}
    />
  );
}
