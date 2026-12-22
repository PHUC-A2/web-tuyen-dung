import { NotFoundView } from '@/components/layout';

/** Trang 404 cho khu vực ứng viên của nhà tuyển dụng. */
export default function CompanyCandidatesNotFound() {
  return (
    <NotFoundView
      title="Không tìm thấy ứng viên"
      description="Hồ sơ ứng viên không tồn tại hoặc bạn không có quyền truy cập."
      primaryAction={{ label: 'Danh sách ứng viên', href: '/company/candidates' }}
      secondaryAction={{ label: 'Về tổng quan', href: '/company' }}
    />
  );
}
