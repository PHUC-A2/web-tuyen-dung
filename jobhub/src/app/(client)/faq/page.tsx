import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronDown, HelpCircle, MessageCircle } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { ContentHero } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Câu hỏi thường gặp — JobHub',
  description:
    'Giải đáp các câu hỏi thường gặp về tài khoản, hồ sơ, ứng tuyển và tuyển dụng trên Student Career Connect.',
};

const FAQ_GROUPS: { title: string; items: { question: string; answer: string }[] }[] = [
  {
    title: 'Dành cho sinh viên',
    items: [
      {
        question: 'Tôi có mất phí khi sử dụng nền tảng không?',
        answer:
          'Không. Sinh viên có thể tạo hồ sơ, xây dựng CV, tìm kiếm và ứng tuyển việc làm hoàn toàn miễn phí.',
      },
      {
        question: 'Làm thế nào để tạo CV trực tuyến?',
        answer:
          'Sau khi đăng nhập, vào mục “CV của tôi” và chọn “Tạo CV mới”. Bạn điền thông tin theo hướng dẫn, chọn mẫu và lưu lại; hệ thống sẽ tạo CV để bạn tải về.',
      },
      {
        question: 'Làm sao để ứng tuyển một tin tuyển dụng?',
        answer:
          'Mở trang chi tiết việc làm và chọn “Ứng tuyển”. Bạn có thể chọn CV đã tạo hoặc tải lên CV có sẵn, sau đó theo dõi trạng thái đơn ứng tuyển trong mục “Đơn ứng tuyển”.',
      },
      {
        question: 'Tôi muốn cập nhật kỹ năng và mong muốn công việc ở đâu?',
        answer:
          'Trong phần “Hồ sơ của tôi”, bạn có thể cập nhật kỹ năng, học vấn, kinh nghiệm, dự án và mong muốn công việc để nhận gợi ý việc làm chính xác hơn.',
      },
    ],
  },
  {
    title: 'Dành cho nhà tuyển dụng',
    items: [
      {
        question: 'Doanh nghiệp cần làm gì để đăng tin tuyển dụng?',
        answer:
          'Doanh nghiệp tạo tài khoản, hoàn thiện hồ sơ doanh nghiệp và gửi yêu cầu xác minh. Sau khi hồ sơ được duyệt, bạn có thể tạo và đăng tin tuyển dụng.',
      },
      {
        question: 'Tin tuyển dụng được kiểm duyệt như thế nào?',
        answer:
          'Mỗi tin tuyển dụng đều được kiểm duyệt trước khi hiển thị để đảm bảo thông tin chính xác, minh bạch và phù hợp với sinh viên.',
      },
      {
        question: 'Làm sao để tìm ứng viên phù hợp?',
        answer:
          'Bạn có thể tìm kiếm theo tiêu chí, xem danh sách ứng viên gợi ý theo từng tin tuyển dụng, lưu hồ sơ và gửi lời mời ứng tuyển trực tiếp.',
      },
    ],
  },
  {
    title: 'Tài khoản & bảo mật',
    items: [
      {
        question: 'Tôi quên mật khẩu thì phải làm gì?',
        answer:
          'Chọn “Quên mật khẩu” ở trang đăng nhập, nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.',
      },
      {
        question: 'Tôi có thể đăng xuất khỏi tất cả thiết bị không?',
        answer:
          'Có. Trong phần bảo mật tài khoản, bạn có thể đăng xuất khỏi tất cả thiết bị để đảm bảo an toàn.',
      },
    ],
  },
];

/** Trang Câu hỏi thường gặp (nội dung tĩnh công khai). */
export default function FaqPage() {
  return (
    <div className="fade-in">
      <ContentHero
        breadcrumb={[{ label: 'Trang chủ', href: '/' }, { label: 'Câu hỏi thường gặp' }]}
        badge={
          <Badge variant="primary" icon={<HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />}>
            Trợ giúp
          </Badge>
        }
        title="Câu hỏi thường gặp"
        description="Tổng hợp những thắc mắc phổ biến của sinh viên và nhà tuyển dụng khi sử dụng Student Career Connect."
      />

      <section className="app-container flex flex-col gap-10 py-14">
        {FAQ_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-4">
            <h2 className="text-h3 font-bold text-text-primary">{group.title}</h2>
            <div className="flex flex-col gap-3">
              {group.items.map((item) => (
                <details key={item.question} className="group rounded-lg border border-border bg-surface px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-body font-semibold text-text-primary [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-text-tertiary transition-transform duration-200 ease-out group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 text-body-sm text-text-secondary">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="app-container pb-16">
        <Card variant="highlighted" padding="lg" className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-h4 font-semibold text-text-primary">Vẫn còn thắc mắc?</h2>
            <p className="text-body-sm text-text-secondary">Liên hệ đội ngũ hỗ trợ để được giải đáp trực tiếp.</p>
          </div>
          <Link
            href="/contact"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary-600 px-5 text-body font-semibold text-text-inverse transition-colors duration-150 ease-out hover:bg-primary-800"
          >
            <MessageCircle className="h-4 w-4 text-text-inverse" aria-hidden="true" />
            <span className="text-body font-semibold text-text-inverse">Liên hệ hỗ trợ</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </section>
    </div>
  );
}
