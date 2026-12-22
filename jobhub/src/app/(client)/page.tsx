import type { Metadata } from 'next';
import { Briefcase, Building, Target, Users } from 'lucide-react';
import { StatisticCard } from '@/components/ui';
import { HomeRoleCta } from '@/components/home/HomeSections';
import { HomeJobResults } from '@/components/search';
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

/**
 * Trang chủ (T09): danh sách việc làm được đưa lên đầu để làm nổi bật cơ hội tuyển dụng,
 * phần thống kê nền tảng và CTA theo vai trò lùi xuống dưới. Thanh tìm kiếm nằm ở Header
 * dùng chung; khi gõ từ khóa, kết quả gợi ý hiển thị ngay tại trang này.
 */
export default async function HomePage() {
  const featured = await JobService.listPublic({ page: 1, pageSize: 6 });

  return (
    <div className="fade-in">
      {/* Việc làm lên trên */}
      <HomeJobResults initial={featured.items} />

      {/* Thống kê nền tảng */}
      <section className="app-container border-t border-border py-10">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat) => (
            <StatisticCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
          ))}
        </div>
      </section>

      {/* CTA theo vai trò tài khoản */}
      <section className="app-container pb-16">
        <HomeRoleCta />
      </section>
    </div>
  );
}
