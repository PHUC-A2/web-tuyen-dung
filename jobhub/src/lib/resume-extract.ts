import type {
  ExtractedEducation,
  ExtractedExperience,
  ExtractedProject,
  ExtractedSkill,
  ResumeExtractedData,
} from '@/types/resume';

/**
 * Trích xuất & phân tích văn bản CV (T06.2 / UC06).
 *
 * - `extractResumeText`: lấy văn bản thô từ PDF (`pdf-parse`) hoặc DOCX (`mammoth`).
 * - `parseResumeText`: phân tích văn bản thô thành dữ liệu hồ sơ có cấu trúc bằng
 *   phương pháp Heuristic (nhận diện tiêu đề mục + biểu thức chính quy).
 *
 * Lưu ý: CV dạng ảnh scan (không có lớp văn bản) sẽ cho văn bản rỗng → đánh dấu
 * trạng thái FAILED kèm lý do thay vì OCR, theo phạm vi đã thống nhất của đồ án.
 */

/** Phiên bản bộ phân tích, lưu ở `resume_analyses.parser_version`. */
export const RESUME_PARSER_VERSION = 'heuristic-v1';

export type ResumeFileExtension = 'pdf' | 'docx';

/** Lấy văn bản thô từ tệp CV; ném `Error` tiếng Việt khi không đọc được. */
export async function extractResumeText(
  buffer: Buffer,
  extension: ResumeFileExtension,
): Promise<string> {
  if (extension === 'pdf') {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return (result.text ?? '').trim();
    } finally {
      await parser.destroy().catch(() => undefined);
    }
  }

  const mammothModule = await import('mammoth');
  const mammoth = mammothModule.default;
  const result = await mammoth.extractRawText({ buffer });
  return (result.value ?? '').trim();
}

export interface ParsedResume {
  data: ResumeExtractedData;
  /** Độ tin cậy 0..1 cho từng nhóm trường. */
  confidence: Record<string, number>;
}

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_PATTERN = /(?:\+?84|0)(?:[\s.-]?\d){8,10}\b/;
const YEAR_RANGE_PATTERN = /(\d{4})\s*(?:[-–—>]|đến|to)\s*(\d{4}|nay|hiện tại|present)/i;

/** Từ khoá nhận diện tiêu đề mục (không phân biệt hoa/thường). */
const SECTION_KEYWORDS: Array<{ section: keyof SectionBuckets; keywords: string[] }> = [
  { section: 'summary', keywords: ['giới thiệu', 'tóm tắt', 'mục tiêu nghề nghiệp', 'summary', 'objective', 'about'] },
  { section: 'education', keywords: ['học vấn', 'học tập', 'trình độ học vấn', 'education'] },
  { section: 'experience', keywords: ['kinh nghiệm', 'quá trình làm việc', 'experience', 'employment'] },
  { section: 'skills', keywords: ['kỹ năng', 'skills', 'skill'] },
  { section: 'projects', keywords: ['dự án', 'projects', 'project'] },
];

interface SectionBuckets {
  summary: string[];
  education: string[];
  experience: string[];
  skills: string[];
  projects: string[];
}

function normalizeSpaces(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Chuẩn hoá để so khớp tiêu đề mục: bỏ dấu, bỏ ký tự trang trí. */
function normalizeForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Xác định mục của một dòng nếu dòng đó là tiêu đề (ngắn và khớp từ khoá). */
function detectSection(line: string): keyof SectionBuckets | null {
  const cleaned = normalizeForMatch(line);
  if (!cleaned || cleaned.length > 40) return null;

  for (const { section, keywords } of SECTION_KEYWORDS) {
    for (const keyword of keywords) {
      const normalizedKeyword = normalizeForMatch(keyword);
      if (cleaned === normalizedKeyword || cleaned.startsWith(`${normalizedKeyword} `)) {
        return section;
      }
    }
  }
  return null;
}

/** Chia văn bản thành các mục theo tiêu đề; phần đầu (trước mục đầu tiên) coi là phần đầu CV. */
function bucketize(text: string): SectionBuckets {
  const buckets: SectionBuckets = {
    summary: [],
    education: [],
    experience: [],
    skills: [],
    projects: [],
  };

  const lines = text.split(/\r?\n/);
  let current: keyof SectionBuckets | null = null;
  const headerLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const section = detectSection(line);
    if (section) {
      current = section;
      continue;
    }
    if (current) {
      buckets[current].push(line);
    } else {
      headerLines.push(line);
    }
  }

  // Không có tiêu đề mục nào → dùng toàn bộ văn bản để dò thông tin cơ bản.
  if (!buckets.summary.length && !buckets.education.length && !buckets.experience.length) {
    buckets.summary.push(...headerLines);
  }

  return buckets;
}

function extractFullName(headerLines: string[]): string | null {
  for (const line of headerLines) {
    const candidate = normalizeSpaces(line);
    if (!candidate) continue;
    if (EMAIL_PATTERN.test(candidate) || PHONE_PATTERN.test(candidate)) continue;
    // Tên thường ngắn, không chứa số và ít từ.
    if (candidate.length > 60) continue;
    if (/\d/.test(candidate)) continue;
    const words = candidate.split(' ').filter(Boolean);
    if (words.length >= 2 && words.length <= 7) {
      return candidate;
    }
  }
  return null;
}

function splitIntoBlocks(lines: string[]): string[][] {
  const blocks: string[][] = [];
  let block: string[] = [];
  for (const line of lines) {
    if (!line) {
      if (block.length) {
        blocks.push(block);
        block = [];
      }
      continue;
    }
    block.push(line);
  }
  if (block.length) blocks.push(block);
  return blocks;
}

/** Tách một dòng thành các kỹ năng riêng lẻ (dấu phẩy, chấm phẩy, bullet, gạch đầu dòng). */
function parseSkills(lines: string[]): ExtractedSkill[] {
  const items: ExtractedSkill[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const cleaned = line.replace(/^[-•*·▪◦●]+\s*/, '');
    for (const part of cleaned.split(/[,;•|]|\s{2,}/)) {
      const name = normalizeSpaces(part);
      const key = name.toLowerCase();
      if (!name || name.length > 60 || seen.has(key)) continue;
      seen.add(key);
      items.push({ name });
    }
  }
  return items;
}

function parseYearRange(line: string): { startYear: number | null; endYear: number | null; isCurrent: boolean } {
  const match = YEAR_RANGE_PATTERN.exec(line);
  if (match) {
    const startYear = Number(match[1]);
    const endRaw = match[2].toLowerCase();
    const isCurrent = !/^\d+$/.test(endRaw);
    return { startYear, endYear: isCurrent ? null : Number(endRaw), isCurrent };
  }
  const single = /(\d{4})/.exec(line);
  return { startYear: single ? Number(single[1]) : null, endYear: null, isCurrent: false };
}

function parseEducations(lines: string[]): ExtractedEducation[] {
  const result: ExtractedEducation[] = [];
  for (const block of splitIntoBlocks(lines)) {
    const joined = block.join(' ');
    const school = normalizeSpaces(block[0] ?? '');
    if (!school) continue;
    const majorLine = block.find((line) => /ngành|chuyên ngành|major/i.test(line));
    const degreeLine = block.find((line) => /cử nhân|kỹ sư|thạc sĩ|bachelor|engineer|master|degree/i.test(line));
    const { startYear, endYear, isCurrent } = parseYearRange(joined);

    result.push({
      school: school.slice(0, 255),
      major: majorLine
        ? normalizeSpaces(majorLine.replace(/^.*?(?:ngành|chuyên ngành|major)\s*[:\-]?/i, '')).slice(0, 255)
        : '',
      degree: degreeLine ? normalizeSpaces(degreeLine).slice(0, 100) : null,
      startYear,
      endYear,
      isCurrent,
    });
  }
  return result;
}

function parseExperiences(lines: string[]): ExtractedExperience[] {
  const result: ExtractedExperience[] = [];
  for (const block of splitIntoBlocks(lines)) {
    const header = block[0] ?? '';
    const parts = header.split(/\s+(?:[-–—|]|tại|at)\s+/i);
    const position = normalizeSpaces(parts[0] ?? '');
    const companyName = normalizeSpaces(parts[1] ?? block[1] ?? '');
    if (!position && !companyName) continue;

    const { startYear, endYear, isCurrent } = parseYearRange(block.join(' '));
    const description = block.slice(1).join(' ').trim();

    result.push({
      companyName: companyName.slice(0, 255),
      position: position.slice(0, 255),
      startDate: startYear ? `${startYear}-01-01` : null,
      endDate: endYear ? `${endYear}-12-31` : null,
      isCurrent,
      description: description ? description.slice(0, 2000) : null,
    });
  }
  return result;
}

function parseProjects(lines: string[]): ExtractedProject[] {
  const result: ExtractedProject[] = [];
  for (const block of splitIntoBlocks(lines)) {
    const name = normalizeSpaces(block[0] ?? '');
    if (!name) continue;
    const roleLine = block.find((line) => /vai trò|role/i.test(line));
    const description = block
      .slice(1)
      .filter((line) => !/vai trò|role/i.test(line))
      .join(' ')
      .trim();

    result.push({
      name: name.slice(0, 255),
      role: roleLine
        ? normalizeSpaces(roleLine.replace(/^.*?(?:vai trò|role)\s*[:\-]?/i, '')).slice(0, 150)
        : null,
      description: description ? description.slice(0, 2000) : null,
    });
  }
  return result;
}

/** Phân tích văn bản CV thành dữ liệu hồ sơ + điểm tin cậy Heuristic. */
export function parseResumeText(text: string): ParsedResume {
  const normalized = text.replace(/\r\n/g, '\n');
  const buckets = bucketize(normalized);
  const headerText = normalized.split('\n').slice(0, 12).join('\n');

  const emailMatch = EMAIL_PATTERN.exec(normalized);
  const phoneMatch = PHONE_PATTERN.exec(normalized);
  const fullName = extractFullName(headerText.split('\n'));

  const summary = buckets.summary.map(normalizeSpaces).filter(Boolean).join(' ').trim();
  const skills = parseSkills(buckets.skills);
  const educations = parseEducations(buckets.education);
  const experiences = parseExperiences(buckets.experience);
  const projects = parseProjects(buckets.projects);

  const data: ResumeExtractedData = {
    fullName,
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? normalizeSpaces(phoneMatch[0]) : null,
    summary: summary ? summary.slice(0, 2000) : null,
    educations,
    skills,
    experiences,
    projects,
  };

  const confidence: Record<string, number> = {
    fullName: fullName ? 0.6 : 0,
    email: emailMatch ? 0.95 : 0,
    phone: phoneMatch ? 0.9 : 0,
    summary: summary ? 0.6 : 0,
    educations: educations.length ? 0.6 : 0,
    skills: skills.length ? 0.7 : 0,
    experiences: experiences.length ? 0.6 : 0,
    projects: projects.length ? 0.6 : 0,
  };

  return { data, confidence };
}
