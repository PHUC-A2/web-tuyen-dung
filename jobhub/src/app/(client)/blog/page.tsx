import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, FileText, GraduationCap, Lightbulb, Search, TrendingUp } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { ContentHero } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Cẩm nang nghề nghiệp — JobHub',
  description:
    'Kinh nghiệm viết CV, kỹ năng phỏng vấn và định hướng nghề nghiệp dành cho sinh viên trên Student Career Connect.',
};

const TOPICS = [
  {
    icon: <FileText className="h-5 w-5" aria-hidden="true" />,
    category: 'CV & Hồ sơ',
    title: 'Viết CV ấn tượng cho sinh viên mới ra trường',
    description: 'Cách trình bày thông tin, chọn mẫu và làm nổi bật kỹ năng, dự án để thu hút nhà tuyển dụng.',
    href: '/cv',
    cta: 'Tạo CV trực tuyến',
  },
  {
    icon: <Search className="h-5 w-5" aria-hidden="true" />,
    category: 'Tìm việc',
    title: 'Tìm việc làm phù hợp với ngành học',
    description: 'Cách sử dụng bộ lọc và gợi ý thông minh để nhanh chóng tìm đúng cơ hội phù hợp.',
    href: '/jobs',
    cta: 'Khám phá việc làm',
  },
  {
    icon: <GraduationCap className="h-5 w-5" aria-hidden="true" />,
    category: 'Định hướng',
    title: 'Chọn ngành, chọn nghề: bắt đầu từ đâu?',
    description: 'Gợi ý cách xác định thế mạnh, sở thích và mục tiêu nghề nghiệp ngay từ khi còn đi học.',
    href: '/about',
    cta: 'Tìm hiểu nền tảng',
  },
  {
    icon: <TrendingUp className="h-5 w-5" aria-hidden="true" />,
    category: 'Kỹ năng',
    title: 'Kỹ năng mềm nhà tuyển dụng luôn tìm kiếm',
    description: 'Những kỹ năng giao tiếp, làm việc nhóm và quản lý thời gian giúp bạn ghi điểm khi ứng tuyển.',
    href: '/profile',
    cta: 'Cập nhật hồ sơ',
  },
  {
    icon: <Lightbulb className="h-5 w-5" aria-hidden="true" />,
    category: 'Phỏng vấn',
    title: 'Bí quyết tự tin trong buổi phỏng vấn đầu tiên',
    description: 'Chuẩn bị trước câu hỏi thường gặp, cách trình bày và giữ tâm lý thoải mái khi phỏng vấn.',
    href: '/faq',
    cta: 'Xem giải đáp',
  },
  {
    icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
    category: 'Thực tập',
    title: 'Tận dụng kỳ thực tập để phát triển sự nghiệp',
    description: 'Cách biến kỳ thực tập thành bước đệm cho công việc chính thức sau khi tốt nghiệp.',
    href: '/jobs',
    cta: 'Tìm thực tập',
  },
];

/** Trang Cẩm nang nghề nghiệp (nội dung tĩnh công khai). */
export default function BlogPage() {
  return (
    <div className="fade-in">
      <ContentHero
        breadcrumb={[{ label: 'Trang chủ', href: '/' }, { label: 'Cẩm nang nghề nghiệp' }]}
        badge={
          <Badge variant="primary" icon={<BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}>
            Cẩm nang
          </Badge>
        }
        title="Cẩm nang nghề nghiệp"
        description="Kiến thức và kinh nghiệm giúp sinh viên viết CV, tìm việc và định hướng phát triển sự nghiệp."
      />

      <section className="app-container py-14">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((topic) => (
            <Card key={topic.title} variant="interactive" padding="lg" className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                  {topic.icon}
                </span>
                <Badge variant="neutral">{topic.category}</Badge>
              </div>
              <h2 className="text-h4 font-semibold text-text-primary">{topic.title}</h2>
              <p className="flex-1 text-body-sm text-text-secondary">{topic.description}</p>
              <Link
                href={topic.href}
                className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-700 transition-colors duration-150 ease-out hover:text-primary-800"
              >
                {topic.cta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
