import { NotFoundView } from '@/components/layout';

/** Trang 404 toàn cục — áp dụng cho mọi đường dẫn không tồn tại trong hệ thống. */
export default function GlobalNotFound() {
  return (
    <main className="app-container flex min-h-screen items-center justify-center py-16">
      <NotFoundView
        title="Không tìm thấy trang"
        description="Đường dẫn bạn truy cập không tồn tại hoặc đã bị di chuyển. Hãy kiểm tra lại địa chỉ."
        primaryAction={{ label: 'Về trang chủ', href: '/' }}
        secondaryAction={{ label: 'Tìm việc làm', href: '/jobs' }}
      />
    </main>
  );
}
