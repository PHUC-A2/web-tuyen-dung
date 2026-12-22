import { NotFoundView } from '@/components/layout';

/** Trang 404 cho khu vực CV của sinh viên (hiển thị trong khung Dashboard). */
export default function CvNotFound() {
  return (
    <NotFoundView
      title="Không tìm thấy CV"
      description="CV bạn truy cập không tồn tại hoặc đã bị xóa. Hãy chọn một CV khác trong danh sách."
      primaryAction={{ label: 'Danh sách CV', href: '/cv' }}
      secondaryAction={{ label: 'Tạo CV mới', href: '/cv/builder' }}
    />
  );
}
