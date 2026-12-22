import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { ContentHero } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Bảng giá dịch vụ — JobHub',
  description:
    'Các gói dịch vụ dành cho sinh viên và nhà tuyển dụng trên Student Career Connect: đăng tin, tìm ứng viên và công cụ hỗ trợ tuyển dụng.',
};

const PLANS = [
  {
    key: 'student',
    name: 'Sinh viên',
    price: 'Miễn phí',
    note: 'Dành cho sinh viên tìm việc',
    highlighted: false,
    features: [
      'Tạo và quản lý hồ sơ cá nhân',
      'Xây dựng CV trực tuyến theo mẫu',
      'Tìm kiếm và ứng tuyển việc làm',
      'Nhận gợi ý việc làm phù hợp',
      'Lưu việc làm và nhận lời mời',
    ],
    primaryCta: { label: 'Đăng ký ngay', href: '/register' },
  },
  {
    key: 'employer',
    name: 'Nhà tuyển dụng',
    price: 'Miễn phí',
    note: 'Gói khởi đầu cho doanh nghiệp',
    highlighted: true,
    features: [
      'Tạo hồ sơ doanh nghiệp và xác minh',
      'Đăng tin tuyển dụng cơ bản',
      'Tìm kiếm ứng viên theo tiêu chí',
      'Quản lý đơn ứng tuyển',
      'Gợi ý ứng viên phù hợp',
    ],
    primaryCta: { label: 'Bắt đầu tuyển dụng', href: '/register' },
  },
  {
    key: 'premium',
    name: 'Doanh nghiệp',
    price: 'Liên hệ',
    note: 'Gói nâng cao theo nhu cầu',
    highlighted: false,
    features: [
      'Đăng tin tuyển dụng không giới hạn',
      'Ưu tiên hiển thị tin tuyển dụng',
      'Bộ lọc ứng viên nâng cao',
      'Hỗ trợ tư vấn tuyển dụng 1:1',
      'Báo cáo hiệu quả tuyển dụng',
    ],
    primaryCta: { label: 'Liên hệ tư vấn', href: '/contact' },
  },
];

/** Trang Bảng giá dịch vụ (nội dung tĩnh công khai). */
export default function PricingPage() {
  return (
    <div className="fade-in">
      <ContentHero
        breadcrumb={[{ label: 'Trang chủ', href: '/' }, { label: 'Bảng giá dịch vụ' }]}
        badge={
          <Badge variant="primary" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
            Bảng giá
          </Badge>
        }
        title="Bảng giá dịch vụ"
        description="Sinh viên sử dụng nền tảng hoàn toàn miễn phí. Doanh nghiệp bắt đầu với gói đăng tin cơ bản và nâng cấp khi cần."
      />

      <section className="app-container py-14">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <Card
              key={plan.key}
              variant={plan.highlighted ? 'highlighted' : 'standard'}
              padding="lg"
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-h4 font-semibold text-text-primary">{plan.name}</h2>
                  {plan.highlighted ? <Badge variant="primary">Phổ biến</Badge> : null}
                </div>
                <p className="text-caption text-text-tertiary">{plan.note}</p>
                <p className="text-h2 font-bold text-text-primary">{plan.price}</p>
              </div>

              <ul className="flex flex-1 flex-col gap-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-body-sm text-text-secondary">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={plan.primaryCta.href}
                className={
                  plan.highlighted
                    ? 'inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary-600 px-5 text-body font-semibold text-text-inverse! transition-colors duration-150 ease-out hover:bg-primary-800'
                    : 'inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-surface px-5 text-body font-semibold text-primary-700 ring-1 ring-inset ring-border-strong transition-colors duration-150 ease-out hover:bg-primary-50'
                }
              >
                {plan.primaryCta.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          ))}
        </div>
      </section>

      <section className="app-container pb-16">
        <p className="text-body-sm text-text-tertiary">
          Mọi gói dịch vụ có thể được điều chỉnh theo nhu cầu thực tế của doanh nghiệp. Vui lòng liên hệ bộ phận tư vấn
          để được báo giá chi tiết.
        </p>
      </section>
    </div>
  );
}
