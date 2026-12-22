import { existsSync } from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type { ResumeContentDto } from '@/types/resume';

/**
 * Sinh PDF CV từ nội dung Builder (T06.1) bằng `pdfkit`.
 *
 * Tiếng Việt cần font Unicode (TrueType). Ưu tiên font đóng gói trong
 * `public/fonts`, sau đó tới các font hệ thống thông dụng; nếu không tìm thấy
 * sẽ dùng Helvetica mặc định (vẫn xuất được tệp, chỉ có thể thiếu dấu).
 */

const FONT_CANDIDATES = [
  path.join(process.cwd(), 'public', 'fonts', 'DejaVuSans.ttf'),
  path.join(process.cwd(), 'public', 'fonts', 'NotoSans-Regular.ttf'),
  'C:\\Windows\\Fonts\\arial.ttf',
  'C:\\Windows\\Fonts\\segoeui.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
  '/Library/Fonts/Arial.ttf',
];

function resolveUnicodeFont(): string | null {
  for (const candidate of FONT_CANDIDATES) {
    try {
      // Đường dẫn font là tuyệt đối (font hệ thống); kiểm tra tại runtime, không trace vào bundle.
      if (existsSync(/* turbopackIgnore: true */ candidate)) return candidate;
    } catch {
      // Bỏ qua đường dẫn không hợp lệ.
    }
  }
  return null;
}

/** Thu thập toàn bộ luồng PDF thành Buffer. */
function collectPdf(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    try {
      build(doc);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/** Tạo PDF CV theo mẫu đã chọn và trả về Buffer nhị phân. */
export async function generateResumePdf(content: ResumeContentDto): Promise<Buffer> {
  const fontPath = resolveUnicodeFont();
  const fontName = 'ResumeFont';
  const boldName = 'ResumeFontBold';

  return collectPdf((doc) => {
    if (fontPath) {
      doc.registerFont(fontName, fontPath);
      doc.registerFont(boldName, fontPath);
      doc.font(fontName);
    } else {
      doc.font('Helvetica');
    }

    const title = (text: string, options: { size?: number; gapBefore?: number } = {}) => {
      doc.moveDown(options.gapBefore ?? 0.6);
      doc.font(fontPath ? boldName : 'Helvetica-Bold').fontSize(options.size ?? 13).fillColor('#111827');
      doc.text(text.toUpperCase(), { characterSpacing: 0.5 });
      doc.fillColor('#111827').font(fontPath ? fontName : 'Helvetica').fontSize(10);
      doc.moveDown(0.2);
    };

    const line = (text: string, options: { size?: number; color?: string; gap?: number } = {}) => {
      doc.fontSize(options.size ?? 10).fillColor(options.color ?? '#374151');
      doc.text(text, { lineGap: options.gap ?? 1 });
    };

    // Đầu CV: họ tên + tiêu đề + liên hệ.
    doc.fillColor('#111827').font(fontPath ? boldName : 'Helvetica-Bold').fontSize(22);
    doc.text(content.fullName || 'Họ và tên');
    if (content.headline) {
      doc.moveDown(0.1);
      doc.font(fontPath ? fontName : 'Helvetica').fontSize(11).fillColor('#4b5563');
      doc.text(content.headline);
    }

    const contact = [content.email, content.phone, content.address].filter(Boolean).join('  •  ');
    if (contact) {
      doc.moveDown(0.2);
      doc.font(fontPath ? fontName : 'Helvetica').fontSize(9.5).fillColor('#6b7280');
      doc.text(contact);
    }

    if (content.summary) {
      title('Giới thiệu');
      line(content.summary);
    }

    if (content.skills.length > 0) {
      title('Kỹ năng');
      line(content.skills.join(', '));
    }

    if (content.educations.length > 0) {
      title('Học vấn');
      for (const item of content.educations) {
        doc.font(fontPath ? boldName : 'Helvetica-Bold').fontSize(10.5).fillColor('#111827');
        doc.text(item.school || '—');
        doc.font(fontPath ? fontName : 'Helvetica').fontSize(9.5).fillColor('#4b5563');
        const meta = [item.major, item.degree, item.period].filter(Boolean).join(' · ');
        if (meta) doc.text(meta);
        doc.moveDown(0.3);
      }
    }

    if (content.experiences.length > 0) {
      title('Kinh nghiệm làm việc');
      for (const item of content.experiences) {
        doc.font(fontPath ? boldName : 'Helvetica-Bold').fontSize(10.5).fillColor('#111827');
        doc.text(item.position || item.company || '—');
        doc.font(fontPath ? fontName : 'Helvetica').fontSize(9.5).fillColor('#4b5563');
        const meta = [item.company, item.period].filter(Boolean).join(' · ');
        if (meta) doc.text(meta);
        if (item.description) {
          doc.fillColor('#374151');
          doc.text(item.description, { lineGap: 1 });
        }
        doc.moveDown(0.3);
      }
    }

    if (content.projects.length > 0) {
      title('Dự án');
      for (const item of content.projects) {
        doc.font(fontPath ? boldName : 'Helvetica-Bold').fontSize(10.5).fillColor('#111827');
        doc.text(item.name || '—');
        doc.font(fontPath ? fontName : 'Helvetica').fontSize(9.5).fillColor('#4b5563');
        if (item.role) doc.text(`Vai trò: ${item.role}`);
        if (item.description) {
          doc.fillColor('#374151');
          doc.text(item.description, { lineGap: 1 });
        }
        doc.moveDown(0.3);
      }
    }
  });
}
