import { NotFoundView } from '@/components/layout';

/** Trang 404 cho khu vực tin tuyển dụng của nhà tuyển dụng. */
export default function CompanyJobsNotFound() {
  return (
    <NotFoundView
      title="Không tìm thấy tin tuyển dụng"
      description="Tin tuyển dụng không tồn tại hoặc không thuộc quyền quản lý của bạn."
      primaryAction={{ label: 'Danh sách tin tuyển dụng', href: '/company/jobs' }}
      secondaryAction={{ label: 'Tạo tin mới', href: '/company/jobs/create' }}
    />
  );
}
