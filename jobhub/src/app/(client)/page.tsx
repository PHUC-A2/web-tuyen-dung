import type { Metadata } from 'next';
import Link from 'next/link';
import { Briefcase, Building, ChevronRight, SearchX, Sparkles, Target, Users } from 'lucide-react';
import { Badge, Card, EmptyState, StatisticCard } from '@/components/ui';
import { HomeCta, HomeSearch } from '@/components/home/HomeSections';
import { JobCard } from '@/components/job/JobCard';
import { JobService } from '@/services';

export const metadata: Metadata = {
  title: 'JobHub — Nền tảng việc làm dành cho sinh viên',
  description:
    'Tìm kiếm việc làm, thực tập phù hợp với kỹ năng, ngành học và mong muốn của bạn. Kết nối sinh viên với doanh nghiệp uy tín.',
};

/** Làm mới danh sách việc làm nổi bật tối đa mỗi 60 giây (ISR). */
export const revalidate = 60;

const STATS = [
  { label: 'Việc làm đang tuyển', value: '12.500+', icon: <Briefcase className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Doanh nghiệp đồng hành', value: '3.200+', icon: <Building className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Sinh viên đã tham gia', value: '85.000+', icon: <Users className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Tỷ lệ kết nối thành công', value: '92%', icon: <Target className="h-6 w-6" aria-hidden="true" /> },
];

/** Trang chủ (T09): Hero tìm kiếm + việc làm nổi bật lấy từ API công khai. */
export default async function HomePage() {
  const featured = await JobService.listPublic({ page: 1, pageSize: 6 });

  return (
    <div className="fade-in">
      {/* Hero */}
      <section className="border-b border-border bg-surface">
        <div className="app-container flex flex-col items-center gap-6 py-16 text-center sm:py-20">
          <Badge variant="primary" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
            Nền tảng việc làm dành riêng cho sinh viên
          </Badge>
          <h1 className="max-w-3xl text-display font-bold tracking-tight text-text-primary">
            Kết nối sinh viên với cơ hội nghề nghiệp phù hợp
          </h1>
          <p className="max-w-2xl text-body-lg text-text-secondary">
            Tìm kiếm việc làm, thực tập và xây dựng hồ sơ chuyên nghiệp chỉ trong vài phút. Gợi ý việc làm thông minh
            dựa trên kỹ năng, ngành học và mong muốn của bạn.
          </p>
          <HomeSearch />
        </div>
      </section>

      {/* Thống kê */}
      <section className="app-container -mt-8 pb-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat) => (
            <StatisticCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
          ))}
        </div>
      </section>

      {/* Việc làm nổi bật */}
      <section className="app-container py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-h2 font-bold text-text-primary">Việc làm nổi bật</h2>
            <p className="text-body text-text-secondary">Cơ hội mới nhất từ các doanh nghiệp đang tuyển dụng.</p>
          </div>
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-700 transition-colors duration-150 ease-out hover:text-primary-800"
          >
            Xem tất cả
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {featured.items.length === 0 ? (
          <Card padding="none">
            <EmptyState
              icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
              title="Chưa có tin tuyển dụng nào"
              description="Hiện chưa có tin tuyển dụng đang mở. Vui lòng quay lại sau để khám phá cơ hội mới."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.items.map((job, index) => (
              <JobCard key={job.id} job={job} index={index} />
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="app-container pb-16">
        <Card variant="highlighted" padding="lg" className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-h3 font-bold text-text-primary">Bạn là doanh nghiệp đang tìm kiếm nhân tài?</h2>
          <p className="max-w-2xl text-body text-text-secondary">
            Đăng tin tuyển dụng miễn phí và tiếp cận hơn 85.000 sinh viên đang tìm cơ hội việc làm trên toàn quốc.
          </p>
          <HomeCta />
        </Card>
      </section>
    </div>
  );
}
