import type {
  JobEmploymentType,
  JobLevel,
  JobMajorRelevance,
  JobSkillRequirement,
  JobStatus,
  Proficiency,
  VerificationStatus,
  WorkMode,
} from './enums';

/**
 * DTO tin tuyển dụng dùng chung cho Service, API và UI (T08 — quản lý tin của nhà
 * tuyển dụng, T09 — tìm kiếm/lọc & xem chi tiết phía Client).
 */

export interface JobSkillDto {
  skillId: number;
  skillName: string;
  requirementType: JobSkillRequirement;
  minProficiency: Proficiency | null;
}

export interface JobMajorDto {
  majorId: number;
  majorName: string;
  relevance: JobMajorRelevance;
}

/** Thông tin doanh nghiệp rút gọn hiển thị kèm tin tuyển dụng. */
export interface JobCompanySummaryDto {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  province: string | null;
  verificationStatus: VerificationStatus;
}

/** DTO đầy đủ cho trang chi tiết & biểu mẫu chỉnh sửa. */
export interface JobDto {
  id: number;
  companyId: number;
  title: string;
  slug: string;
  description: string;
  requirements: string | null;
  benefits: string | null;
  industryId: number;
  industryName: string | null;
  employmentType: JobEmploymentType;
  jobLevel: JobLevel;
  workMode: WorkMode;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  isSalaryNegotiable: boolean;
  quantity: number;
  location: string | null;
  province: string | null;
  deadline: string;
  status: JobStatus;
  /** `true` khi tin đã PUBLISHED nhưng quá hạn ứng tuyển (BR04). */
  isExpired: boolean;
  /** Chỉ hiển thị cho chủ sở hữu: lý do bị từ chối kiểm duyệt. */
  rejectionReason: string | null;
  publishedAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  skills: JobSkillDto[];
  majors: JobMajorDto[];
  company: JobCompanySummaryDto | null;
}

/** DTO rút gọn cho Job Card / bảng danh sách. */
export interface JobListItemDto {
  id: number;
  companyId: number;
  slug: string;
  title: string;
  companyName: string;
  companySlug: string;
  companyLogoUrl: string | null;
  companyVerificationStatus: VerificationStatus;
  industryId: number;
  industryName: string | null;
  employmentType: JobEmploymentType;
  jobLevel: JobLevel;
  workMode: WorkMode;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  isSalaryNegotiable: boolean;
  location: string | null;
  province: string | null;
  deadline: string;
  status: JobStatus;
  isExpired: boolean;
  publishedAt: string | null;
  createdAt: string;
  skills: { id: number; name: string }[];
}

/** Kết quả phân trang danh sách tin tuyển dụng. */
export interface JobListResultDto {
  items: JobListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Bộ lọc dùng chung cho danh sách công khai (T09.1) và danh sách quản lý (T08.3). */
export interface JobListQuery {
  keyword?: string;
  industryId?: number;
  skillIds?: number[];
  province?: string;
  employmentType?: JobEmploymentType;
  jobLevel?: JobLevel;
  workMode?: WorkMode;
  /** Lọc theo khoảng lương giao nhau: salaryMin ≤ job.salaryMax và salaryMax ≥ job.salaryMin. */
  salaryMin?: number;
  salaryMax?: number;
  status?: JobStatus;
  page: number;
  pageSize: number;
}
