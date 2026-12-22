'use client';

import { useRouter } from 'next/navigation';
import { FileText, Rocket, Search, Sparkles } from 'lucide-react';
import { Button, Card, Skeleton } from '@/components/ui';
import { useAuth } from '@/components/shared';

/**
 * Khối CTA cuối trang chủ, hiển thị theo vai trò tài khoản.
 *
 * - Sinh viên: ưu tiên xây dựng hồ sơ/CV và việc làm gợi ý.
 * - Nhà tuyển dụng (và khách chưa đăng nhập): mời đăng tin/đăng ký doanh nghiệp, tìm ứng viên.
 *
 * Nhờ đó thông tin đăng ký doanh nghiệp không bị trộn vào giao diện dành cho sinh viên
 * và ngược lại.
 */
export function HomeRoleCta() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Card variant="highlighted" padding="lg">
        <Skeleton className="mx-auto h-6 w-2/3" />
        <Skeleton className="mx-auto mt-4 h-4 w-1/2" />
        <Skeleton className="mx-auto mt-6 h-11 w-48" />
      </Card>
    );
  }

  if (user?.role === 'STUDENT') {
    return (
      <Card variant="highlighted" padding="lg" className="flex flex-col items-center gap-4 text-center">
        <h2 className="text-h3 font-bold text-text-primary">Sẵn sàng cho cơ hội tiếp theo?</h2>
        <p className="max-w-2xl text-body text-text-secondary">
          Hoàn thiện hồ sơ và tạo CV chuyên nghiệp để nhận gợi ý việc làm phù hợp với kỹ năng và ngành học của bạn.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="lg" leftIcon={<FileText className="h-4 w-4" aria-hidden="true" />} onClick={() => router.push('/cv')}>
            Tạo CV trực tuyến
          </Button>
          <Button
            variant="secondary"
            size="lg"
            leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/matching')}
          >
            Việc làm gợi ý
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card variant="highlighted" padding="lg" className="flex flex-col items-center gap-4 text-center">
      <h2 className="text-h3 font-bold text-text-primary">Bạn là sinh viên đang tìm kiếm việc làm, hay doanh nghiệp đang tìm kiếm nhân tài?</h2>
      <p className="max-w-2xl text-body text-text-secondary">
        Sinh viên có thể tìm việc làm theo tiêu chí và doanh nghiệp có thể tìm kiếm ứng viên phù hợp.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        {user?.role === 'EMPLOYER' ? (
          <Button
            size="lg"
            leftIcon={<Rocket className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/company/jobs/create')}
          >
            Đăng tin tuyển dụng
          </Button>
        ) : (
          <Button size="lg" leftIcon={<Rocket className="h-4 w-4" aria-hidden="true" />} onClick={() => router.push('/register')}>
            Đăng ký ngay
          </Button>
        )}
        <Button
          variant="secondary"
          size="lg"
          leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
          onClick={() => router.push('/company/candidates')}
        >
          Tìm kiếm...
        </Button>
      </div>
    </Card>
  );
}
