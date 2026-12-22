import type { ResumeAnalysisStatus, ResumeSourceType, ResumeStatus } from './enums';

/**
 * DTO cho CV (T06 — UC05/UC06): CV Builder, tải lên & trích xuất, xác nhận dữ liệu.
 */

/** Các mẫu CV có sẵn trong CV Builder. */
export const RESUME_TEMPLATES = ['CLASSIC', 'MODERN', 'MINIMAL'] as const;
export type ResumeTemplate = (typeof RESUME_TEMPLATES)[number];

export interface ResumeContentEducation {
  school: string;
  major: string;
  degree: string | null;
  period: string;
}

export interface ResumeContentExperience {
  company: string;
  position: string;
  period: string;
  description: string | null;
}

export interface ResumeContentProject {
  name: string;
  role: string | null;
  description: string | null;
}

/** Nội dung CV do Builder sinh từ hồ sơ sinh viên (lưu ở `resumes.content_json`). */
export interface ResumeContentDto {
  template: ResumeTemplate;
  fullName: string;
  headline: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  summary: string | null;
  skills: string[];
  educations: ResumeContentEducation[];
  experiences: ResumeContentExperience[];
  projects: ResumeContentProject[];
}

export interface ExtractedEducation {
  school: string;
  major: string;
  degree: string | null;
  startYear: number | null;
  endYear: number | null;
  isCurrent: boolean;
}

export interface ExtractedSkill {
  name: string;
}

export interface ExtractedExperience {
  companyName: string;
  position: string;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
}

export interface ExtractedProject {
  name: string;
  role: string | null;
  description: string | null;
}

/** Dữ liệu trích xuất từ CV (lưu ở `resume_analyses.extracted_data`). */
export interface ResumeExtractedData {
  fullName: string | null;
  email: string | null;
  phone: string | null;
  summary: string | null;
  educations: ExtractedEducation[];
  skills: ExtractedSkill[];
  experiences: ExtractedExperience[];
  projects: ExtractedProject[];
}

export interface ResumeAnalysisDto {
  id: number;
  resumeId: number;
  status: ResumeAnalysisStatus;
  extractedText: string | null;
  extractedData: ResumeExtractedData | null;
  confirmedData: ResumeExtractedData | null;
  confidenceData: Record<string, number> | null;
  parserVersion: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
}

export interface ResumeDto {
  id: number;
  title: string;
  sourceType: ResumeSourceType;
  originalFileUrl: string | null;
  generatedFileUrl: string | null;
  content: ResumeContentDto | null;
  isDefault: boolean;
  status: ResumeStatus;
  /** Trạng thái bản phân tích mới nhất (dùng hiển thị tiến trình trên danh sách CV). */
  analysisStatus: ResumeAnalysisStatus | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeUploadResultDto {
  resume: ResumeDto;
  analysis: ResumeAnalysisDto;
}

/** Kết quả xác nhận dữ liệu trích xuất: số bản ghi ghi vào hồ sơ + trường bị bỏ qua. */
export interface ResumeConfirmResultDto {
  analysis: ResumeAnalysisDto;
  applied: {
    education: number;
    skill: number;
    experience: number;
    project: number;
  };
  skipped: string[];
}
