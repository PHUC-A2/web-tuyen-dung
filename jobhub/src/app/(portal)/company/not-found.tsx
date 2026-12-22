import { NotFoundView } from '@/components/layout';

/**
 * Trang 404 cho khu vực nhà tuyển dụng (/company) — dự phòng chung cho các mục
 * con chưa có `not-found.tsx` riêng (hồ sơ, ứng tuyển, lời mời, matching, ...).
 */
export default function CompanyNotFound() {
  return (
    <div className="app-container py-16">
      <NotFoundView
        title="Không tìm thấy trang"
        description="Mục bạn truy cập không tồn tại hoặc không thuộc quyền quản lý của doanh nghiệp bạn."
        primaryAction={{ label: 'Về hồ sơ doanh nghiệp', href: '/company' }}
        secondaryAction={{ label: 'Quản lý tin tuyển dụng', href: '/company/jobs' }}
      />
    </div>
  );
}
