import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui';
import { ContentHero } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Chính sách bảo mật — JobHub',
  description: 'Chính sách bảo mật và xử lý dữ liệu cá nhân của nền tảng Student Career Connect.',
};

const SECTIONS: { title: string; paragraphs: string[] }[] = [
  {
    title: '1. Giới thiệu',
    paragraphs: [
      'Chúng tôi tôn trọng và cam kết bảo vệ quyền riêng tư của người dùng. Chính sách này giải thích cách chúng tôi thu thập, sử dụng và bảo vệ thông tin cá nhân của bạn.',
    ],
  },
  {
    title: '2. Thông tin chúng tôi thu thập',
    paragraphs: [
      'Thông tin tài khoản: họ tên, email, số điện thoại, ảnh đại diện và vai trò (sinh viên hoặc nhà tuyển dụng).',
      'Thông tin hồ sơ: học vấn, kinh nghiệm, kỹ năng, dự án và mong muốn công việc mà bạn chủ động cung cấp.',
      'Dữ liệu sử dụng: các thao tác trên nền tảng giúp chúng tôi cải thiện chất lượng dịch vụ.',
    ],
  },
  {
    title: '3. Mục đích sử dụng thông tin',
    paragraphs: [
      'Cung cấp và vận hành các tính năng của nền tảng như tạo CV, ứng tuyển và gợi ý việc làm phù hợp.',
      'Kết nối sinh viên với nhà tuyển dụng, hỗ trợ quá trình tuyển dụng và gửi thông báo liên quan đến tài khoản của bạn.',
    ],
  },
  {
    title: '4. Chia sẻ thông tin',
    paragraphs: [
      'Thông tin hồ sơ của bạn chỉ được chia sẻ với nhà tuyển dụng khi bạn chủ động ứng tuyển hoặc đồng ý nhận lời mời.',
      'Chúng tôi không bán hoặc trao đổi dữ liệu cá nhân của bạn cho bên thứ ba vì mục đích thương mại.',
    ],
  },
  {
    title: '5. Lưu trữ và bảo mật',
    paragraphs: [
      'Dữ liệu được lưu trữ trên hệ thống bảo mật, phân quyền truy cập và áp dụng các biện pháp kỹ thuật để ngăn chặn truy cập trái phép.',
      'Chúng tôi chỉ lưu trữ thông tin trong thời gian cần thiết cho mục đích đã nêu hoặc theo yêu cầu của pháp luật.',
    ],
  },
  {
    title: '6. Quyền của người dùng',
    paragraphs: [
      'Bạn có quyền truy cập, chỉnh sửa hoặc xóa thông tin cá nhân trong phần hồ sơ của mình.',
      'Bạn có thể yêu cầu chúng tôi giải thích về cách xử lý dữ liệu hoặc yêu cầu xóa tài khoản bất kỳ lúc nào.',
    ],
  },
  {
    title: '7. Cookie',
    paragraphs: [
      'Nền tảng sử dụng cookie để duy trì phiên đăng nhập và ghi nhớ tùy chọn của bạn, giúp trải nghiệm sử dụng liền mạch hơn.',
    ],
  },
  {
    title: '8. Thay đổi chính sách',
    paragraphs: [
      'Chính sách này có thể được cập nhật theo thời gian. Phiên bản mới sẽ được công bố trên trang này và có hiệu lực ngay khi đăng tải.',
    ],
  },
];

/** Trang Chính sách bảo mật (nội dung tĩnh công khai). */
export default function PrivacyPage() {
  return (
    <div className="fade-in">
      <ContentHero
        breadcrumb={[{ label: 'Trang chủ', href: '/' }, { label: 'Chính sách bảo mật' }]}
        badge={
          <Badge variant="primary" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
            Bảo mật
          </Badge>
        }
        title="Chính sách bảo mật"
        description="Chúng tôi cam kết bảo vệ thông tin cá nhân của bạn. Tìm hiểu cách dữ liệu của bạn được thu thập, sử dụng và bảo vệ."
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
            Nếu có câu hỏi về chính sách bảo mật, vui lòng{' '}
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
