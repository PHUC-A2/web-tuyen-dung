import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { Badge } from '@/components/ui';
import { ContentHero } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Điều khoản sử dụng — JobHub',
  description: 'Điều khoản sử dụng nền tảng Student Career Connect dành cho sinh viên và nhà tuyển dụng.',
};

const SECTIONS: { title: string; paragraphs: string[] }[] = [
  {
    title: '1. Giới thiệu',
    paragraphs: [
      'Chào mừng bạn đến với Student Career Connect. Khi truy cập và sử dụng nền tảng, bạn đồng ý tuân thủ các điều khoản được nêu trong tài liệu này.',
      'Nếu không đồng ý với bất kỳ nội dung nào dưới đây, vui lòng ngừng sử dụng dịch vụ.',
    ],
  },
  {
    title: '2. Tài khoản người dùng',
    paragraphs: [
      'Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và mọi hoạt động diễn ra dưới tài khoản của mình. Vui lòng thông báo ngay cho chúng tôi khi phát hiện truy cập trái phép.',
      'Thông tin đăng ký cần chính xác và được cập nhật thường xuyên để đảm bảo quyền lợi của bạn.',
    ],
  },
  {
    title: '3. Quyền và nghĩa vụ của sinh viên',
    paragraphs: [
      'Sinh viên được tạo hồ sơ, xây dựng CV, tìm kiếm và ứng tuyển việc làm miễn phí trên nền tảng.',
      'Sinh viên cam kết cung cấp thông tin trung thực và không sử dụng nền tảng vào mục đích gian lận hoặc gây hại cho người khác.',
    ],
  },
  {
    title: '4. Quyền và nghĩa vụ của nhà tuyển dụng',
    paragraphs: [
      'Nhà tuyển dụng được đăng tin và tìm kiếm ứng viên theo quy định. Tin tuyển dụng phải mô tả đúng vị trí, quyền lợi và yêu cầu công việc.',
      'Nghiêm cấm đăng tin sai sự thật, thu phí ứng viên hoặc sử dụng thông tin ứng viên cho mục đích ngoài tuyển dụng.',
    ],
  },
  {
    title: '5. Nội dung đăng tải và kiểm duyệt',
    paragraphs: [
      'Mọi nội dung đăng tải phải tuân thủ pháp luật và thuần phong mỹ tục. Chúng tôi có quyền kiểm duyệt, chỉnh sửa hoặc gỡ bỏ nội dung vi phạm mà không cần báo trước.',
    ],
  },
  {
    title: '6. Sở hữu trí tuệ',
    paragraphs: [
      'Thương hiệu, giao diện và nội dung do nền tảng cung cấp thuộc quyền sở hữu của chúng tôi. Bạn không được sao chép, sử dụng cho mục đích thương mại khi chưa có sự đồng ý.',
    ],
  },
  {
    title: '7. Giới hạn trách nhiệm',
    paragraphs: [
      'Chúng tôi nỗ lực đảm bảo thông tin chính xác nhưng không chịu trách nhiệm cho các thỏa thuận giữa sinh viên và doanh nghiệp ngoài phạm vi nền tảng.',
    ],
  },
  {
    title: '8. Thay đổi điều khoản',
    paragraphs: [
      'Chúng tôi có thể cập nhật điều khoản theo thời gian. Phiên bản mới sẽ có hiệu lực khi được công bố trên trang này.',
    ],
  },
];

/** Trang Điều khoản sử dụng (nội dung tĩnh công khai). */
export default function TermsPage() {
  return (
    <div className="fade-in">
      <ContentHero
        breadcrumb={[{ label: 'Trang chủ', href: '/' }, { label: 'Điều khoản sử dụng' }]}
        badge={
          <Badge variant="primary" icon={<FileText className="h-3.5 w-3.5" aria-hidden="true" />}>
            Pháp lý
          </Badge>
        }
        title="Điều khoản sử dụng"
        description="Các quy định áp dụng khi bạn sử dụng nền tảng Student Career Connect. Vui lòng đọc kỹ trước khi sử dụng dịch vụ."
      />

      <section className="app-container py-14">
        <div className="flex max-w-3xl flex-col gap-8">
          {SECTIONS.map((section) => (
            <div key={section.title} className="flex flex-col gap-2">
              <h2 className="text-h4 font-semibold text-text-primary">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-body text-text-secondary">
                  {paragraph}
                </p>
              ))}
            </div>
          ))}

          <p className="text-body-sm text-text-tertiary">
            Mọi thắc mắc về điều khoản, vui lòng{' '}
            <Link href="/contact" className="font-medium text-primary-700 hover:text-primary-800">
              liên hệ với chúng tôi
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
