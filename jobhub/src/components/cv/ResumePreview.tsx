import type { ReactNode } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RESUME_TEMPLATE_LABELS } from './cvLabels';
import type { ResumeContentDto } from '@/types/resume';

/**
 * Xem trước nội dung CV từ `content_json` (T06.1). Thuần hiển thị, không phụ thuộc
 * trạng thái nên dùng được cho cả xem trước trong Builder và trang chi tiết CV.
 */
export function ResumePreview({ content, className }: { content: ResumeContentDto; className?: string }) {
  const template = content.template;
  const contact = [content.email, content.phone, content.address].filter(Boolean) as string[];

  return (
    <article
      className={cn(
        'mx-auto w-full max-w-[820px] rounded-lg border border-border bg-surface p-8 text-text-primary shadow-sm',
        template === 'MODERN' && 'border-t-4 border-t-primary-600',
        className,
      )}
    >
      <header
        className={cn(
          'flex flex-col gap-2 border-b border-border pb-4',
          template === 'CLASSIC' && 'items-center text-center',
          template === 'MODERN' && 'items-start rounded-md bg-primary-50 px-4 py-3',
          template === 'MINIMAL' && 'items-start',
        )}
      >
        <div className="flex flex-col gap-1">
          <h1
            className={cn(
              'text-h2 font-bold text-text-primary',
              template === 'MINIMAL' && 'text-h3 font-semibold',
            )}
          >
            {content.fullName || 'Họ và tên'}
          </h1>
          {content.headline ? (
            <p className="text-body-lg font-medium text-primary-700">{content.headline}</p>
          ) : null}
        </div>

        {contact.length > 0 ? (
          <ul
            className={cn(
              'flex flex-wrap gap-x-5 gap-y-1 text-body-sm text-text-secondary',
              template === 'CLASSIC' && 'justify-center',
            )}
          >
            {content.email ? (
              <li className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {content.email}
              </li>
            ) : null}
            {content.phone ? (
              <li className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {content.phone}
              </li>
            ) : null}
            {content.address ? (
              <li className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {content.address}
              </li>
            ) : null}
          </ul>
        ) : null}
      </header>

      <div className="flex flex-col gap-6 pt-5">
        {content.summary ? <PreviewSection title="Giới thiệu">{content.summary}</PreviewSection> : null}

        {content.skills.length > 0 ? (
          <PreviewSection title="Kỹ năng">
            <div className="flex flex-wrap gap-2">
              {content.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-primary-200 bg-badge-primary-bg px-2.5 py-1 text-caption font-semibold text-badge-primary-text"
                >
                  {skill}
                </span>
              ))}
            </div>
          </PreviewSection>
        ) : null}

        {content.educations.length > 0 ? (
          <PreviewSection title="Học vấn">
            <ul className="flex flex-col gap-3">
              {content.educations.map((item, index) => (
                <li key={`${item.school}-${index}`} className="flex flex-col gap-0.5">
                  <span className="text-body font-semibold text-text-primary">{item.school || 'Trường học'}</span>
                  <span className="text-body-sm text-text-secondary">
                    {[item.major, item.degree].filter(Boolean).join(' • ')}
                  </span>
                  {item.period ? <span className="text-caption text-text-tertiary">{item.period}</span> : null}
                </li>
              ))}
            </ul>
          </PreviewSection>
        ) : null}

        {content.experiences.length > 0 ? (
          <PreviewSection title="Kinh nghiệm làm việc">
            <ul className="flex flex-col gap-3">
              {content.experiences.map((item, index) => (
                <li key={`${item.company}-${index}`} className="flex flex-col gap-0.5">
                  <span className="text-body font-semibold text-text-primary">
                    {item.position || 'Vị trí'}
                    {item.company ? ` • ${item.company}` : ''}
                  </span>
                  {item.period ? <span className="text-caption text-text-tertiary">{item.period}</span> : null}
                  {item.description ? (
                    <span className="text-body-sm text-text-secondary">{item.description}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </PreviewSection>
        ) : null}

        {content.projects.length > 0 ? (
          <PreviewSection title="Dự án">
            <ul className="flex flex-col gap-3">
              {content.projects.map((item, index) => (
                <li key={`${item.name}-${index}`} className="flex flex-col gap-0.5">
                  <span className="text-body font-semibold text-text-primary">
                    {item.name || 'Dự án'}
                    {item.role ? ` • ${item.role}` : ''}
                  </span>
                  {item.description ? (
                    <span className="text-body-sm text-text-secondary">{item.description}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </PreviewSection>
        ) : null}

        {content.skills.length === 0 &&
        content.educations.length === 0 &&
        content.experiences.length === 0 &&
        content.projects.length === 0 &&
        !content.summary ? (
          <p className="text-body-sm text-text-tertiary">
            CV chưa có nội dung. Hãy bổ sung thông tin hồ sơ để CV đầy đủ hơn.
          </p>
        ) : null}
      </div>

      <footer className="pt-6 text-center text-caption text-text-muted">
        Mẫu: {RESUME_TEMPLATE_LABELS[template]}
      </footer>
    </article>
  );
}

function PreviewSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-body-sm font-semibold uppercase tracking-wide text-primary-700">{title}</h2>
      <div className="text-body-sm leading-relaxed text-text-secondary">{children}</div>
    </section>
  );
}
