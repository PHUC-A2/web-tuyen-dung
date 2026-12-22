import type { Company, Resume, ResumeAnalysis } from '@/models';
import type { CompanyDto } from '@/types/company';
import type { ResumeAnalysisDto, ResumeContentDto, ResumeDto, ResumeExtractedData } from '@/types/resume';

/**
 * Chuyển model Sequelize sang DTO cho T06 (CV) và T07 (hồ sơ doanh nghiệp).
 */

/** Bản phân tích mới nhất có thể được `include` kèm trong danh sách/truy vấn CV. */
type ResumeWithAnalyses = Resume & { analyses?: ResumeAnalysis[] };

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

export function toResumeDto(resume: Resume): ResumeDto {
  const latest = (resume as ResumeWithAnalyses).analyses?.[0] ?? null;

  return {
    id: resume.id,
    title: resume.title,
    sourceType: resume.sourceType,
    originalFileUrl: resume.originalFileUrl,
    generatedFileUrl: resume.generatedFileUrl,
    content: (resume.contentJson as ResumeContentDto | null) ?? null,
    isDefault: resume.isDefault,
    status: resume.status,
    analysisStatus: latest ? latest.status : null,
    createdAt: resume.createdAt.toISOString(),
    updatedAt: resume.updatedAt.toISOString(),
  };
}

export function toResumeAnalysisDto(analysis: ResumeAnalysis): ResumeAnalysisDto {
  return {
    id: analysis.id,
    resumeId: analysis.resumeId,
    status: analysis.status,
    extractedText: analysis.extractedText,
    extractedData: (analysis.extractedData as ResumeExtractedData | null) ?? null,
    confirmedData: (analysis.confirmedData as ResumeExtractedData | null) ?? null,
    confidenceData: (analysis.confidenceData as Record<string, number> | null) ?? null,
    parserVersion: analysis.parserVersion,
    errorMessage: analysis.errorMessage,
    startedAt: toIso(analysis.startedAt),
    completedAt: toIso(analysis.completedAt),
    confirmedAt: toIso(analysis.confirmedAt),
    createdAt: analysis.createdAt.toISOString(),
  };
}

/** Company kèm quan hệ `industry` khi truy vấn `include`. */
type CompanyWithIndustry = Company & { industry?: { id: number; name: string } | null };

export function toCompanyDto(company: Company): CompanyDto {
  const industry = (company as CompanyWithIndustry).industry ?? null;

  return {
    id: company.id,
    ownerUserId: company.ownerUserId,
    industryId: company.industryId,
    industryName: industry?.name ?? null,
    name: company.name,
    slug: company.slug,
    taxCode: company.taxCode,
    description: company.description,
    website: company.website,
    logoUrl: company.logoUrl,
    email: company.email,
    phone: company.phone,
    address: company.address,
    province: company.province,
    verificationStatus: company.verificationStatus,
    verifiedAt: toIso(company.verifiedAt),
    rejectionReason: company.rejectionReason,
    createdAt: company.createdAt.toISOString(),
    updatedAt: company.updatedAt.toISOString(),
  };
}
