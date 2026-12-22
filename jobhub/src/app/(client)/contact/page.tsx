import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { ContentHero } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Liên hệ — JobHub',
  description:
    'Liên hệ với Student Career Connect qua điện thoại, email hoặc địa chỉ văn phòng để được hỗ trợ nhanh chóng.',
};

const CONTACT_CHANNELS = [
  {
    icon: <MapPin className="h-5 w-5" aria-hidden="true" />,
    label: 'Địa chỉ văn phòng',
    value: '25 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh',
    href: null,
  },
  {
    icon: <Phone className="h-5 w-5" aria-hidden="true" />,
    label: 'Hotline hỗ trợ',
    value: '1900 1000',
    href: 'tel:19001000',
  },
  {
    icon: <Mail className="h-5 w-5" aria-hidden="true" />,
    label: 'Email',
    value: 'hotro@studentcareer.vn',
    href: 'mailto:hotro@studentcareer.vn',
  },
  {
    icon: <Clock className="h-5 w-5" aria-hidden="true" />,
    label: 'Giờ làm việc',
    value: 'Thứ 2 – Thứ 6, 8:00 – 17:30',
    href: null,
  },
];

/** Trang Liên hệ (nội dung tĩnh công khai). */
export default function ContactPage() {
  return (
    <div className="fade-in">
      <ContentHero
        breadcrumb={[{ label: 'Trang chủ', href: '/' }, { label: 'Liên hệ' }]}
        badge={
          <Badge variant="primary" icon={<MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />}>
            Hỗ trợ
          </Badge>
        }
        title="Liên hệ với chúng tôi"
        description="Bạn cần tư vấn về việc làm, hồ sơ hay hợp tác doanh nghiệp? Đội ngũ Student Career Connect luôn sẵn sàng hỗ trợ."
      />

      <section className="app-container py-14">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {CONTACT_CHANNELS.map((channel) => (
            <Card key={channel.label} padding="lg" className="flex items-start gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                {channel.icon}
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-body-sm text-text-secondary">{channel.label}</span>
                {channel.href ? (
                  <a
                    href={channel.href}
                    className="text-body font-semibold text-primary-700 transition-colors duration-150 ease-out hover:text-primary-800"
                  >
                    {channel.value}
                  </a>
                ) : (
                  <span className="text-body font-semibold text-text-primary">{channel.value}</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="app-container pb-16">
        <Card variant="highlighted" padding="lg" className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-h4 font-semibold text-text-primary">Câu hỏi của bạn có thể đã có sẵn câu trả lời</h2>
            <p className="text-body-sm text-text-secondary">
              Xem mục Câu hỏi thường gặp để được giải đáp nhanh về tài khoản, ứng tuyển và tuyển dụng.
            </p>
          </div>
          <Link
            href="/faq"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-surface px-5 text-body font-semibold text-primary-700 ring-1 ring-inset ring-border-strong transition-colors duration-150 ease-out hover:bg-primary-50"
          >
            Xem câu hỏi thường gặp
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </section>
    </div>
  );
}
