import type { JobEmploymentType, JobLevel, JobStatus, WorkMode, VerificationStatus } from './enums';
import type { JobMajorDto, JobSkillDto } from './job';

/**
 * DTO cho khu vực quản trị (T18.1 — UC22): kiểm duyệt tin tuyển dụng.
 * Admin xem danh sách tin chờ duyệt, xem nội dung + doanh nghiệp rồi duyệt/từ chối.
 */

export interface AdminJobListItemDto {
  id: number;
  title: string;
  slug: string;
  companyId: number;
  companyName: string;
  companyVerificationStatus: VerificationStatus;
  industryName: string | null;
  employmentType: JobEmploymentType;
  jobLevel: JobLevel;
  workMode: WorkMode;
  province: string | null;
  deadline: string;
  status: JobStatus;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Bộ lọc danh sách tin cho admin (trạng thái, từ khóa) và phân trang. */
export interface AdminJobListQuery {
  status?: JobStatus;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface AdminJobListDto {
  items: AdminJobListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Thông tin doanh nghiệp đăng tin (hiển thị kèm khi admin kiểm duyệt). */
export interface AdminJobCompanyDto {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  province: string | null;
  verificationStatus: VerificationStatus;
  email: string | null;
  phone: string | null;
  address: string | null;
  website: string | null;
  industryName: string | null;
}

export interface AdminJobDetailDto extends AdminJobListItemDto {
  description: string;
  requirements: string | null;
  benefits: string | null;
  quantity: number;
  location: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  isSalaryNegotiable: boolean;
  reviewedById: number | null;
  company: AdminJobCompanyDto | null;
  skills: JobSkillDto[];
  majors: JobMajorDto[];
}

/** Quyết định kiểm duyệt tin: duyệt đăng (PUBLISHED) hoặc từ chối (REJECTED + lý do). */
export const ADMIN_JOB_DECISIONS = ['PUBLISHED', 'REJECTED'] as const;
export type AdminJobDecision = (typeof ADMIN_JOB_DECISIONS)[number];
