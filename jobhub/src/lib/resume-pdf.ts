import { existsSync } from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { RESUME_TEMPLATE_LABELS } from '@/components/cv/cvLabels';
import type { ResumeContentDto, ResumeTemplate } from '@/types/resume';

/**
 * Sinh PDF CV từ nội dung Builder (T06.1) bằng `pdfkit`.
 *
 * PDF bám sát giao diện xem trước `ResumePreview` để bản xuất khớp với CV tạo trên
 * web: ba mẫu (CLASSIC/MODERN/MINIMAL), màu thương hiệu (đỏ primary), nhãn kỹ năng bo
 * tròn và kèm nhận diện thương hiệu.
 *
 * Tiếng Việt cần font Unicode (TrueType): ưu tiên font đóng gói trong `public/fonts`,
 * sau đó tới font hệ thống; nếu không tìm thấy sẽ dùng Helvetica mặc định (vẫn xuất
 * được tệp, chỉ có thể thiếu dấu).
 */

const REGULAR_FONT_CANDIDATES = [
  path.join(process.cwd(), 'public', 'fonts', 'DejaVuSans.ttf'),
  path.join(process.cwd(), 'public', 'fonts', 'NotoSans-Regular.ttf'),
  'C:\\Windows\\Fonts\\arial.ttf',
  'C:\\Windows\\Fonts\\segoeui.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
  '/Library/Fonts/Arial.ttf',
];

const BOLD_FONT_CANDIDATES = [
  path.join(process.cwd(), 'public', 'fonts', 'DejaVuSans-Bold.ttf'),
  path.join(process.cwd(), 'public', 'fonts', 'NotoSans-Bold.ttf'),
  'C:\\Windows\\Fonts\\arialbd.ttf',
  'C:\\Windows\\Fonts\\segoeuib.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
  '/Library/Fonts/Arial Bold.ttf',
];

/** Bảng màu thương hiệu (đồng bộ `src/styles/_tokens.scss`). */
const COLORS = {
  primary50: '#fef2f2',
  primary100: '#ffe2e2',
  primary200: '#ffc9c9',
  primary600: '#e7000b',
  primary700: '#c10007',
  textPrimary: '#261c1d',
  textSecondary: '#5f5152',
  textTertiary: '#867779',
  textMuted: '#a49899',
  border: '#eee5e5',
  white: '#ffffff',
} as const;

const MARGIN = 48;

function pickFont(candidates: string[]): string | null {
  for (const candidate of candidates) {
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
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN });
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

/** Vẽ nhận diện thương hiệu (logo học vấn + tên nền tảng) ở góc trên bên trái. */
function drawBrandMark(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  size: number,
  boldFont: string,
): void {
  doc.save();
  doc.roundedRect(x, y, size, size, 5).fill(COLORS.primary600);

  const cx = x + size / 2;
  const cy = y + size / 2;
  // Mũ tốt nghiệp (biểu tượng) màu trắng: phần thân mũ (hình thoi) + đế mũ.
  doc
    .polygon(
      [cx, cy - size * 0.26],
      [cx + size * 0.36, cy - size * 0.08],
      [cx, cy + size * 0.1],
      [cx - size * 0.36, cy - size * 0.08],
    )
    .fill(COLORS.white);
  doc
    .polygon(
      [cx - size * 0.2, cy + size * 0.08],
      [cx + size * 0.2, cy + size * 0.08],
      [cx + size * 0.13, cy + size * 0.28],
      [cx - size * 0.13, cy + size * 0.28],
    )
    .fill(COLORS.white);
  doc.restore();

  doc.font(boldFont).fontSize(size * 0.62);
  doc.fillColor(COLORS.textPrimary).text('Student', x + size + 8, y + size * 0.16, { continued: true });
  doc.fillColor(COLORS.primary700).text('Career');
}

/** Tạo PDF CV theo mẫu đã chọn và trả về Buffer nhị phân. */
export async function generateResumePdf(content: ResumeContentDto): Promise<Buffer> {
  const regularPath = pickFont(REGULAR_FONT_CANDIDATES);
  const boldPath = pickFont(BOLD_FONT_CANDIDATES) ?? regularPath;

  const regular = regularPath ? 'ResumeRegular' : 'Helvetica';
  const bold = boldPath ? 'ResumeBold' : 'Helvetica-Bold';

  return collectPdf((doc) => {
    if (regularPath) doc.registerFont('ResumeRegular', regularPath);
    if (boldPath) doc.registerFont('ResumeBold', boldPath);

    const template: ResumeTemplate = content.template ?? 'CLASSIC';
    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - MARGIN * 2;
    const isModern = template === 'MODERN';
    const align = template === 'CLASSIC' ? 'center' : 'left';

    const nameText = content.fullName || 'Họ và tên';
    const headline = content.headline?.trim() ? content.headline.trim() : null;
    const contactText = [content.email, content.phone, content.address]
      .filter((value): value is string => Boolean(value && value.trim()))
      .join('   •   ');

    const padX = isModern ? 12 : 0;
    const padY = isModern ? 9 : 0;
    const innerWidth = contentWidth - padX * 2;
    // Cỡ chữ quy đổi từ giao diện xem trước `ResumePreview` (px → pt, ×0.75) để bản
    // xuất PDF khớp với CV tạo trên web: tên 24px→18pt (MINIMAL 20px→15pt), chức danh
    // 16px→12pt, liên hệ 13px→9.75pt, tiêu đề mục 13px→9.75pt, nội dung 13px→9.75pt.
    const nameFontSize = template === 'MINIMAL' ? 15 : 18;
    const headlineFontSize = 12;
    const contactFontSize = 9.75;
    const sectionTitleFontSize = 9.75;
    const bodyFontSize = 9.75;
    const captionFontSize = 9;
    const periodFontSize = 9;

    const ensureSpace = (height: number) => {
      if (doc.y + height > doc.page.height - MARGIN) doc.addPage();
    };

    // Mẫu MODERN: viền trên đậm màu thương hiệu (border-t-4 border-t-primary-600 ≈ 3pt).
    if (isModern) doc.rect(0, 0, pageWidth, 3).fill(COLORS.primary600);

    // --- Nhận diện thương hiệu ---
    drawBrandMark(doc, MARGIN, MARGIN, 20, bold);

    // --- Khối tiêu đề (họ tên + chức danh + liên hệ) ---
    const headerTop = MARGIN + 20 + 16;

    doc.font(bold).fontSize(nameFontSize);
    let blockHeight = doc.heightOfString(nameText, { width: innerWidth, align });
    if (headline) {
      doc.font(regular).fontSize(headlineFontSize);
      blockHeight += 4 + doc.heightOfString(headline, { width: innerWidth, align });
    }
    if (contactText) {
      doc.font(regular).fontSize(contactFontSize);
      blockHeight += 5 + doc.heightOfString(contactText, { width: innerWidth, align });
    }
    blockHeight += padY * 2 + 6;

    if (isModern) {
      doc.roundedRect(MARGIN, headerTop - padY, contentWidth, blockHeight, 6).fill(COLORS.primary50);
    }

    doc.font(bold).fontSize(nameFontSize).fillColor(COLORS.textPrimary);
    doc.text(nameText, MARGIN + padX, headerTop, { width: innerWidth, align });

    if (headline) {
      doc.moveDown(0.15);
      doc.font(regular).fontSize(headlineFontSize).fillColor(COLORS.primary700);
      doc.text(headline, MARGIN + padX, doc.y, { width: innerWidth, align });
    }

    if (contactText) {
      doc.moveDown(0.2);
      doc.font(regular).fontSize(contactFontSize).fillColor(COLORS.textSecondary);
      doc.text(contactText, MARGIN + padX, doc.y, { width: innerWidth, align });
    }

    // Đường phân cách dưới khối tiêu đề.
    const headerBottom = isModern ? headerTop - padY + blockHeight : doc.y;
    doc.save();
    doc.lineWidth(1).strokeColor(COLORS.border);
    doc.moveTo(MARGIN, headerBottom + 6).lineTo(MARGIN + contentWidth, headerBottom + 6).stroke();
    doc.restore();
    doc.y = headerBottom + 18;

    // --- Các hàm vẽ phần thân ---
    const sectionTitle = (title: string) => {
      ensureSpace(34);
      doc.moveDown(0.9);
      doc.font(bold).fontSize(sectionTitleFontSize).fillColor(COLORS.primary700);
      doc.text(title.toUpperCase(), { characterSpacing: 0.6 });
      doc.moveDown(0.25);
    };

    const paragraph = (text: string, size = bodyFontSize, color: string = COLORS.textSecondary) => {
      doc.font(regular).fontSize(size).fillColor(color);
      doc.text(text, { lineGap: 2 });
    };

    const renderSkills = (skills: string[]) => {
      const fontSize = captionFontSize;
      const badgePadX = 9;
      const badgePadY = 4;
      const gap = 6;
      const rowHeight = fontSize + badgePadY * 2;
      const maxX = MARGIN + contentWidth;

      let x = MARGIN;
      let y = doc.y;
      doc.font(bold).fontSize(fontSize);

      for (const skill of skills) {
        const label = skill.trim();
        if (!label) continue;

        const badgeWidth = doc.widthOfString(label) + badgePadX * 2;
        if (x > MARGIN && x + badgeWidth > maxX) {
          x = MARGIN;
          y += rowHeight + gap;
        }
        if (y + rowHeight > doc.page.height - MARGIN) {
          doc.addPage();
          y = doc.y;
          x = MARGIN;
        }

        doc
          .roundedRect(x, y, badgeWidth, rowHeight, rowHeight / 2)
          .fillAndStroke(COLORS.primary100, COLORS.primary200);
        doc.font(bold).fontSize(fontSize).fillColor(COLORS.primary700);
        doc.text(label, x + badgePadX, y + badgePadY, { lineBreak: false });
        x += badgeWidth + gap;
      }

      doc.y = y + rowHeight;
    };

    const renderEducations = () => {
      content.educations.forEach((item, index) => {
        if (index > 0) doc.moveDown(0.35);
        doc.font(bold).fontSize(bodyFontSize).fillColor(COLORS.textPrimary);
        doc.text(item.school || 'Trường học');
        const meta = [item.major, item.degree].filter(Boolean).join(' • ');
        if (meta) {
          doc.font(regular).fontSize(bodyFontSize).fillColor(COLORS.textSecondary);
          doc.text(meta);
        }
        if (item.period) {
          doc.font(regular).fontSize(periodFontSize).fillColor(COLORS.textTertiary);
          doc.text(item.period);
        }
      });
    };

    const renderExperiences = () => {
      content.experiences.forEach((item, index) => {
        if (index > 0) doc.moveDown(0.45);
        doc.font(bold).fontSize(bodyFontSize).fillColor(COLORS.textPrimary);
        doc.text(`${item.position || 'Vị trí'}${item.company ? ` • ${item.company}` : ''}`);
        if (item.period) {
          doc.font(regular).fontSize(periodFontSize).fillColor(COLORS.textTertiary);
          doc.text(item.period);
        }
        if (item.description) {
          doc.font(regular).fontSize(bodyFontSize).fillColor(COLORS.textSecondary);
          doc.text(item.description, { lineGap: 2 });
        }
      });
    };

    const renderProjects = () => {
      content.projects.forEach((item, index) => {
        if (index > 0) doc.moveDown(0.45);
        doc.font(bold).fontSize(bodyFontSize).fillColor(COLORS.textPrimary);
        doc.text(`${item.name || 'Dự án'}${item.role ? ` • ${item.role}` : ''}`);
        if (item.description) {
          doc.font(regular).fontSize(bodyFontSize).fillColor(COLORS.textSecondary);
          doc.text(item.description, { lineGap: 2 });
        }
      });
    };

    // --- Nội dung ---
    const isEmpty =
      !content.summary &&
      content.skills.length === 0 &&
      content.educations.length === 0 &&
      content.experiences.length === 0 &&
      content.projects.length === 0;

    if (isEmpty) {
      paragraph(
        'CV chưa có nội dung. Hãy bổ sung thông tin hồ sơ để CV đầy đủ hơn.',
        bodyFontSize,
        COLORS.textTertiary,
      );
    }

    if (content.summary) {
      sectionTitle('Giới thiệu');
      paragraph(content.summary);
    }

    if (content.skills.length > 0) {
      sectionTitle('Kỹ năng');
      renderSkills(content.skills);
    }

    if (content.educations.length > 0) {
      sectionTitle('Học vấn');
      renderEducations();
    }

    if (content.experiences.length > 0) {
      sectionTitle('Kinh nghiệm làm việc');
      renderExperiences();
    }

    if (content.projects.length > 0) {
      sectionTitle('Dự án');
      renderProjects();
    }

    // --- Chân trang ---
    doc.moveDown(1.5);
    ensureSpace(20);
    doc.font(regular).fontSize(9).fillColor(COLORS.textMuted);
    doc.text(`Mẫu: ${RESUME_TEMPLATE_LABELS[template]}`, { align: 'center' });
  });
}
