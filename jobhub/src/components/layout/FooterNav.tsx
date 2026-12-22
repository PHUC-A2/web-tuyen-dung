'use client';

import Link from 'next/link';
import { useAuth } from '@/components/shared';
import type { UserRole } from '@/types/enums';

interface FooterGroup {
  title: string;
  /** Vai trò mà nhóm liên kết này hướng tới; `undefined` = hiển thị cho mọi người. */
  audience?: UserRole;
  links: { label: string; href: string }[];
}

const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: 'Dành cho sinh viên',
    audience: 'STUDENT',
    links: [
      { label: 'Tìm việc làm', href: '/jobs' },
      { label: 'Tạo CV trực tuyến', href: '/cv' },
      { label: 'Việc làm gợi ý', href: '/matching' },
      { label: 'Cẩm nang nghề nghiệp', href: '/blog' },
    ],
  },
  {
    title: 'Dành cho doanh nghiệp',
    audience: 'EMPLOYER',
    links: [
      { label: 'Đăng tin tuyển dụng', href: '/company/jobs/create' },
      { label: 'Tìm ứng viên', href: '/company/candidates' },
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

/**
 * Nhóm liên kết chân trang, tách theo vai trò tài khoản: tài khoản sinh viên không thấy
 * nhóm dành cho doanh nghiệp và ngược lại; khách chưa đăng nhập thấy đầy đủ.
 */
export function FooterNav() {
  const { user } = useAuth();
  const role = user?.role;

  const groups = FOOTER_GROUPS.filter((group) => {
    if (group.audience === 'STUDENT') return role !== 'EMPLOYER';
    if (group.audience === 'EMPLOYER') return role !== 'STUDENT';
    return true;
  });

  return (
    <>
      {groups.map((group) => (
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
    </>
  );
}
