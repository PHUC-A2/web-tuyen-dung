import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Briefcase, Building, Compass, HeartHandshake, ShieldCheck, Sparkles, Target, Users } from 'lucide-react';
import { Badge, Card, StatisticCard } from '@/components/ui';
import { ContentHero } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Giới thiệu — JobHub',
  description:
    'Student Career Connect là nền tảng kết nối sinh viên với cơ hội việc làm, thực tập và nhà tuyển dụng uy tín trên toàn quốc.',
};

const STATS = [
  { label: 'Việc làm đang tuyển', value: '12.500+', icon: <Briefcase className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Doanh nghiệp đồng hành', value: '3.200+', icon: <Building className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Sinh viên đã tham gia', value: '85.000+', icon: <Users className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Tỷ lệ kết nối thành công', value: '92%', icon: <Target className="h-6 w-6" aria-hidden="true" /> },
];

const VALUES = [
  {
    icon: <Target className="h-5 w-5" aria-hidden="true" />,
    title: 'Định hướng đúng người, đúng việc',
    description:
      'Gợi ý việc làm dựa trên kỹ năng, ngành học và mong muốn của sinh viên, giúp bạn tìm đúng cơ hội phù hợp.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Minh bạch & an toàn',
    description:
      'Doanh nghiệp được xác minh, tin tuyển dụng được kiểm duyệt trước khi hiển thị tới sinh viên.',
  },
  {
    icon: <HeartHandshake className="h-5 w-5" aria-hidden="true" />,
    title: 'Đồng hành cùng sinh viên',
    description:
      'Không chỉ tìm việc — chúng tôi hỗ trợ xây dựng CV, hồ sơ chuyên nghiệp và kỹ năng phỏng vấn.',
  },
];

/** Trang Giới thiệu nền tảng (nội dung tĩnh công khai). */
export default function AboutPage() {
  return (
    <div className="fade-in">
      <ContentHero
        breadcrumb={[{ label: 'Trang chủ', href: '/' }, { label: 'Giới thiệu' }]}
        badge={
          <Badge variant="primary" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
            Về nền tảng
          </Badge>
        }
        title="Về Student Career Connect"
        description="Chúng tôi xây dựng nền tảng kết nối sinh viên với cơ hội việc làm chất lượng, giúp bạn khởi đầu sự nghiệp ngay từ khi còn ngồi trên ghế nhà trường."
      />

      <section className="app-container py-14">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-4">
            <h2 className="text-h2 font-bold text-text-primary">Sứ mệnh của chúng tôi</h2>
            <p className="text-body text-text-secondary">
              Giúp mọi sinh viên — bất kể nơi đâu — đều có thể tiếp cận cơ hội việc làm, thực tập và phát triển kỹ năng
              một cách bình đẳng. Chúng tôi tin rằng một khởi đầu đúng hướng sẽ tạo nên sự nghiệp bền vững.
            </p>
            <p className="text-body text-text-secondary">
              Với sự đồng hành của hàng nghìn doanh nghiệp uy tín, nền tảng giúp rút ngắn khoảng cách giữa nhà trường và
              thị trường lao động.
            </p>
          </div>
          <Card variant="highlighted" padding="lg" className="flex flex-col gap-3">
            <Compass className="h-7 w-7 text-primary-600" aria-hidden="true" />
            <h3 className="text-h4 font-semibold text-text-primary">Tầm nhìn</h3>
            <p className="text-body text-text-secondary">
              Trở thành nền tảng kết nối sinh viên và doanh nghiệp được tin dùng hàng đầu, góp phần nâng cao chất lượng
              nguồn nhân lực trẻ.
            </p>
          </Card>
        </div>
      </section>

      <section className="app-container pb-14">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat) => (
            <StatisticCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
          ))}
        </div>
      </section>

      <section className="app-container pb-14">
        <div className="mb-6 flex flex-col gap-1">
          <h2 className="text-h2 font-bold text-text-primary">Giá trị cốt lõi</h2>
          <p className="text-body text-text-secondary">Những nguyên tắc định hướng mọi hoạt động của chúng tôi.</p>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {VALUES.map((value) => (
            <Card key={value.title} padding="lg" className="flex flex-col gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                {value.icon}
              </span>
              <h3 className="text-h4 font-semibold text-text-primary">{value.title}</h3>
              <p className="text-body-sm text-text-secondary">{value.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="app-container pb-16">
        <Card variant="highlighted" padding="lg" className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-h3 font-bold text-text-primary">Sẵn sàng bắt đầu sự nghiệp của bạn?</h2>
          <p className="max-w-2xl text-body text-text-secondary">
            Tạo tài khoản miễn phí, xây dựng hồ sơ chuyên nghiệp và khám phá hàng nghìn cơ hội việc làm phù hợp.
          </p>
          <Link
            href="/register"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-surface px-5 text-body font-semibold text-primary-700 ring-1 ring-inset ring-border-strong transition-colors duration-150 ease-out hover:bg-primary-50"
          >
            Đăng ký ngay
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </section>
    </div>
  );
}
