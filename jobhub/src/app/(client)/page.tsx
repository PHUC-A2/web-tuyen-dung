'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Building,
  ChevronRight,
  MapPin,
  Rocket,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, SearchInput, StatisticCard } from '@/components/ui';
import { fadeInUp } from '@/lib/motion';

const STATS = [
  { label: 'Việc làm đang tuyển', value: '12.500+', icon: <Briefcase className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Doanh nghiệp đồng hành', value: '3.200+', icon: <Building className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Sinh viên đã tham gia', value: '85.000+', icon: <Users className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Tỷ lệ kết nối thành công', value: '92%', icon: <Target className="h-6 w-6" aria-hidden="true" /> },
];

const FEATURED_JOBS = [
  {
    id: 1,
    title: 'Thực tập sinh Lập trình Frontend',
    company: 'Công ty Cổ phần Công nghệ Vinasoft',
    location: 'TP. Hồ Chí Minh',
    type: 'Thực tập',
    mode: 'Hybrid',
    salary: '5 - 8 triệu',
    tags: ['ReactJS', 'TypeScript', 'TailwindCSS'],
  },
  {
    id: 2,
    title: 'Nhân viên Phân tích Dữ liệu (Junior)',
    company: 'Ngân hàng TMCP Á Châu',
    location: 'Hà Nội',
    type: 'Toàn thời gian',
    mode: 'Tại văn phòng',
    salary: '10 - 15 triệu',
    tags: ['SQL', 'Python', 'Power BI'],
  },
  {
    id: 3,
    title: 'Content Marketing Part-time',
    company: 'Tập đoàn Truyền thông Sao Việt',
    location: 'Đà Nẵng',
    type: 'Bán thời gian',
    mode: 'Từ xa',
    salary: '4 - 6 triệu',
    tags: ['SEO', 'Copywriting', 'Social Media'],
  },
];

export default function HomePage() {
  const router = useRouter();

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
          <div className="w-full max-w-2xl">
            <SearchInput
              placeholder="Nhập vị trí, kỹ năng hoặc tên doanh nghiệp..."
              aria-label="Tìm kiếm việc làm"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}>
              Tìm việc ngay
            </Button>
            <Button variant="secondary" size="lg" leftIcon={<Rocket className="h-4 w-4" aria-hidden="true" />}>
              Đăng tin tuyển dụng
            </Button>
          </div>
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
          <Button variant="link" rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}>
            Xem tất cả
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURED_JOBS.map((job, index) => (
            <motion.div
              key={job.id}
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              transition={{ delay: index * 0.05 }}
            >
              <Card variant="interactive" className="flex h-full flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-h4 font-semibold text-text-primary">{job.title}</h3>
                    <p className="text-body-sm text-text-secondary">{job.company}</p>
                  </div>
                  <Badge variant="primary">{job.type}</Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-text-tertiary">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {job.location}
                  </span>
                  <span>{job.mode}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {job.tags.map((tag) => (
                    <Badge key={tag} variant="neutral">
                      {tag}
                    </Badge>
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-border-light pt-4">
                  <span className="text-body font-semibold text-primary-700">{job.salary}</span>
                  <Button variant="outline" size="sm">
                    Xem chi tiết
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="app-container pb-16">
        <Card variant="highlighted" padding="lg" className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-h3 font-bold text-text-primary">Bạn là doanh nghiệp đang tìm kiếm nhân tài?</h2>
          <p className="max-w-2xl text-body text-text-secondary">
            Đăng tin tuyển dụng miễn phí và tiếp cận hơn 85.000 sinh viên đang tìm cơ hội việc làm trên toàn quốc.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => router.push('/register')}>
              Đăng ký doanh nghiệp
            </Button>
            <Button variant="secondary" size="lg">
              Tìm hiểu thêm
            </Button>
          </div>
        </Card>
      </section>
    </div>
  );
}
