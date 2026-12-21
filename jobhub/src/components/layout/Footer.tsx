import Link from 'next/link';
import { Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const FOOTER_GROUPS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Dành cho sinh viên',
    links: [
      { label: 'Tìm việc làm', href: '/jobs' },
      { label: 'Tạo CV trực tuyến', href: '/resumes' },
      { label: 'Việc làm gợi ý', href: '/dashboard/matches' },
      { label: 'Cẩm nang nghề nghiệp', href: '/blog' },
    ],
  },
  {
    title: 'Dành cho doanh nghiệp',
    links: [
      { label: 'Đăng tin tuyển dụng', href: '/employer/jobs/new' },
      { label: 'Tìm ứng viên', href: '/employer/candidates' },
      { label: 'Bảng giá dịch vụ', href: '/pricing' },
      { label: 'Liên hệ tư vấn', href: '/contact' },
    ],
  },
  {
    title: 'Về nền tảng',
    links: [
      { label: 'Giới thiệu', href: '/about' },
      { label: 'Điều khoản sử dụng', href: '/terms' },
      { label: 'Chính sách bảo mật', href: '/privacy' },
      { label: 'Câu hỏi thường gặp', href: '/faq' },
    ],
  },
];

/** Footer khu vực Client: thông tin nền tảng, liên kết nhanh và liên hệ. */
export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="app-container py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <BrandLogo />
            <p className="max-w-sm text-body text-text-secondary">
              Nền tảng kết nối sinh viên với cơ hội việc làm chất lượng, giúp bạn xây dựng sự nghiệp ngay từ khi còn
              ngồi trên ghế nhà trường.
            </p>
            <ul className="flex flex-col gap-2 text-body-sm text-text-secondary">
              <li className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                <span>25 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh</span>
              </li>
              <li className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                <a href="tel:19001000" className="transition-colors duration-150 ease-out hover:text-primary-700">
                  1900 1000
                </a>
              </li>
              <li className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                <a
                  href="mailto:hotro@studentcareer.vn"
                  className="transition-colors duration-150 ease-out hover:text-primary-700"
                >
                  hotro@studentcareer.vn
                </a>
              </li>
            </ul>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-3">
              <h2 className="text-body font-semibold text-text-primary">{group.title}</h2>
              <ul className="flex flex-col gap-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-body-sm text-text-secondary transition-colors duration-150 ease-out hover:text-primary-700"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border-light pt-6 sm:flex-row">
          <p className="text-body-sm text-text-tertiary">
            © {new Date().getFullYear()} Student Career Connect. Mọi quyền được bảo lưu.
          </p>
          <div className="flex items-center gap-2">
            <a
              href="https://studentcareer.vn"
              aria-label="Trang thông tin nền tảng"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700"
            >
              <Globe className="h-[18px] w-[18px]" aria-hidden="true" />
            </a>
            <a
              href="/faq"
              aria-label="Cộng đồng hỏi đáp"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-primary-700"
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
