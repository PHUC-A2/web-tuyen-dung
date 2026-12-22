import type { ReactNode } from 'react';
import { Breadcrumb, type BreadcrumbItem } from '@/components/ui';

export interface ContentHeroProps {
  /** Đường dẫn phân cấp; mục cuối là trang hiện tại. */
  breadcrumb: BreadcrumbItem[];
  /** Badge nhãn nhỏ phía trên tiêu đề (tuỳ chọn). */
  badge?: ReactNode;
  title: string;
  description: string;
}

/** Khối tiêu đề dùng chung cho các trang nội dung tĩnh (Giới thiệu, Liên hệ, Điều khoản...). */
export function ContentHero({ breadcrumb, badge, title, description }: ContentHeroProps) {
  return (
    <section className="border-b border-border bg-surface">
      <div className="app-container flex flex-col gap-4 py-12 sm:py-14">
        <Breadcrumb items={breadcrumb} />
        <div className="flex flex-col items-start gap-3">
          {badge}
          <h1 className="text-h1 font-bold tracking-tight text-text-primary">{title}</h1>
          <p className="max-w-3xl text-body-lg text-text-secondary">{description}</p>
        </div>
      </div>
    </section>
  );
}
