import { describe, expect, it } from 'vitest';
import { generateResumePdf } from '@/lib/resume-pdf';
import type { ResumeContentDto, ResumeTemplate } from '@/types/resume';

/**
 * Kiểm thử sinh PDF (T06.1): đảm bảo cả ba mẫu và trường hợp CV rỗng đều tạo ra
 * tệp PDF hợp lệ (không lỗi runtime từ pdfkit: font, nhãn kỹ năng, khối tiêu đề...).
 */
const BASE: Omit<ResumeContentDto, 'template'> = {
  fullName: 'Nguyễn Văn A',
  headline: 'Lập trình viên Frontend',
  email: 'vana@example.com',
  phone: '0912345678',
  address: 'Hà Nội',
  summary: 'Sinh viên năm cuối yêu thích phát triển web.',
  skills: ['React', 'TypeScript', 'Node.js', 'TailwindCSS', 'MySQL', 'Docker'],
  educations: [{ school: 'ĐH Bách Khoa', major: 'CNTT', degree: 'Kỹ sư', period: '2021 - 2025' }],
  experiences: [
    { company: 'ABC', position: 'Thực tập sinh', period: '06/2023 - nay', description: 'Xây dựng giao diện.' },
  ],
  projects: [{ name: 'JobHub', role: 'Dev', description: 'Nền tảng tuyển dụng.' }],
};

describe('generateResumePdf', () => {
  for (const template of ['CLASSIC', 'MODERN', 'MINIMAL'] as ResumeTemplate[]) {
    it(`sinh PDF hợp lệ cho mẫu ${template}`, async () => {
      const buffer = await generateResumePdf({ ...BASE, template });
      expect(buffer.length).toBeGreaterThan(1500);
      expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
    });
  }

  it('sinh PDF cho CV rỗng (empty state)', async () => {
    const buffer = await generateResumePdf({
      template: 'CLASSIC',
      fullName: '',
      headline: null,
      email: '',
      phone: null,
      address: null,
      summary: null,
      skills: [],
      educations: [],
      experiences: [],
      projects: [],
    });
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
  });
});
