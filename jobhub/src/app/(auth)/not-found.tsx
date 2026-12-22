import { NotFoundView } from '@/components/layout';

/** Trang 404 cho khu vực xác thực (/login, /register, /verify-email, ...). */
export default function AuthNotFound() {
  return (
    <NotFoundView
      title="Không tìm thấy trang"
      description="Đường dẫn bạn truy cập không tồn tại. Hãy đăng nhập để tiếp tục."
      primaryAction={{ label: 'Đăng nhập', href: '/login' }}
      secondaryAction={{ label: 'Về trang chủ', href: '/' }}
    />
  );
}
