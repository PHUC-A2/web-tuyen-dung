import type { Company } from '@/models';
import { sequelize } from '@/lib/database';
import { ApiError } from '@/lib/http';
import { hasErrors, validateCompanyVerificationInput } from '@/lib/validation';
import { AuditLogRepository, CompanyRepository } from '@/repositories';
import {
  type AdminCompanyDecision,
  type AdminCompanyDetailDto,
  type AdminCompanyListItemDto,
  type AdminCompanyListDto,
  type AdminCompanyListQuery,
} from '@/types/admin';
import type { RequestContext } from '@/types/auth';
import { NotificationService } from './NotificationService';

/**
 * Nghiệp vụ xác minh doanh nghiệp (T17.2 — UC21).
 *
 * - Danh sách doanh nghiệp (mặc định PENDING), lọc & tìm kiếm; xem thông tin chi tiết.
 * - Duyệt (VERIFIED) hoặc từ chối (REJECTED kèm lý do bắt buộc); cập nhật `verified_by/at`,
 *   `rejection_reason`.
 * - Thông báo kết quả cho nhà tuyển dụng (T16) trong cùng transaction với cập nhật trạng thái.
 * - Ghi `audit_logs` cho mọi quyết định (BR13).
 */

/** Company kèm quan hệ `industry` và `owner` khi truy vấn `include`. */
type CompanyWithRelations = Company & {
  industry?: { id: number; name: string } | null;
  owner?: { id: number; fullName: string; email: string } | null;
};

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function toTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

function toAdminCompanyListItemDto(company: Company): AdminCompanyListItemDto {
  const relations = company as CompanyWithRelations;
  const industry = relations.industry ?? null;
  const owner = relations.owner ?? null;

  return {
    id: company.id,
    ownerUserId: company.ownerUserId,
    ownerName: owner?.fullName ?? null,
    ownerEmail: owner?.email ?? null,
    name: company.name,
    slug: company.slug,
    taxCode: company.taxCode,
    industryName: industry?.name ?? null,
    email: company.email,
    phone: company.phone,
    province: company.province,
    verificationStatus: company.verificationStatus,
    status: company.status,
    verifiedAt: toIso(company.verifiedAt),
    rejectionReason: company.rejectionReason,
    createdAt: company.createdAt.toISOString(),
  };
}

function toAdminCompanyDetailDto(company: Company): AdminCompanyDetailDto {
  return {
    ...toAdminCompanyListItemDto(company),
    description: company.description,
    website: company.website,
    logoUrl: company.logoUrl,
    address: company.address,
    verifiedById: company.verifiedBy,
  };
}

async function safeAudit(input: Parameters<typeof AuditLogRepository.create>[0]): Promise<void> {
  try {
    await AuditLogRepository.create(input);
  } catch (error) {
    console.error('[audit] Không ghi được audit log xác minh doanh nghiệp:', error);
  }
}

export class AdminCompanyService {
  /** T17.2 — danh sách doanh nghiệp kèm lọc trạng thái xác minh, từ khóa và phân trang. */
  static async list(query: AdminCompanyListQuery): Promise<AdminCompanyListDto> {
    const { rows, count } = await CompanyRepository.list(query);
    return {
      items: rows.map(toAdminCompanyListItemDto),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** T17.2 — chi tiết hồ sơ doanh nghiệp phục vụ duyệt/từ chối. */
  static async getDetail(id: number): Promise<AdminCompanyDetailDto> {
    const company = await CompanyRepository.findDetailById(id);
    if (!company) {
      throw new ApiError(404, 'Không tìm thấy hồ sơ doanh nghiệp.');
    }
    return toAdminCompanyDetailDto(company);
  }

  /** T17.2 — duyệt (VERIFIED) hoặc từ chối (REJECTED + lý do) và thông báo cho nhà tuyển dụng. */
  static async verify(
    adminId: number,
    companyId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<AdminCompanyDetailDto> {
    const { values, errors } = validateCompanyVerificationInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu xác minh doanh nghiệp không hợp lệ.', errors);
    }

    const company = await CompanyRepository.findById(companyId);
    if (!company) {
      throw new ApiError(404, 'Không tìm thấy hồ sơ doanh nghiệp.');
    }

    const decision = values.decision as AdminCompanyDecision;
    if (company.verificationStatus === 'VERIFIED') {
      throw new ApiError(409, 'Hồ sơ doanh nghiệp đã được xác minh.');
    }
    if (company.verificationStatus === 'REJECTED' && decision === 'REJECTED') {
      throw new ApiError(409, 'Hồ sơ doanh nghiệp đã ở trạng thái từ chối.');
    }

    const approved = decision === 'VERIFIED';
    const decidedAt = new Date();

    await sequelize.transaction(async (transaction) => {
      await CompanyRepository.updateVerification(
        companyId,
        {
          verificationStatus: decision,
          verifiedBy: adminId,
          verifiedAt: decidedAt,
          rejectionReason: approved ? null : values.rejectionReason,
        },
        transaction,
      );

      await NotificationService.companyVerificationResultToEmployer(
        company.ownerUserId,
        company.name,
        approved,
        values.rejectionReason,
        transaction,
      );
    });

    await safeAudit({
      userId: adminId,
      action: approved ? 'COMPANY_VERIFIED' : 'COMPANY_REJECTED',
      entityType: 'company',
      entityId: companyId,
      oldValues: { verificationStatus: company.verificationStatus },
      newValues: { verificationStatus: decision, rejectionReason: approved ? null : values.rejectionReason },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminCompanyService.getDetail(companyId);
  }

  /** T17.2 — khóa doanh nghiệp: mọi hoạt động liên quan công ty tạm thời dừng. */
  static async lock(
    adminId: number,
    companyId: number,
    context: RequestContext,
  ): Promise<AdminCompanyDetailDto> {
    const company = await CompanyRepository.findById(companyId);
    if (!company) {
      throw new ApiError(404, 'Không tìm thấy hồ sơ doanh nghiệp.');
    }
    if (company.status === 'LOCKED') {
      throw new ApiError(409, 'Doanh nghiệp đã ở trạng thái khóa.');
    }

    await CompanyRepository.updateStatus(companyId, 'LOCKED');

    await safeAudit({
      userId: adminId,
      action: 'COMPANY_LOCKED',
      entityType: 'company',
      entityId: companyId,
      oldValues: { status: company.status },
      newValues: { status: 'LOCKED' },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminCompanyService.getDetail(companyId);
  }

  /** T17.2 — mở khóa doanh nghiệp: khôi phục hoạt động bình thường. */
  static async unlock(
    adminId: number,
    companyId: number,
    context: RequestContext,
  ): Promise<AdminCompanyDetailDto> {
    const company = await CompanyRepository.findById(companyId);
    if (!company) {
      throw new ApiError(404, 'Không tìm thấy hồ sơ doanh nghiệp.');
    }
    if (company.status !== 'LOCKED') {
      throw new ApiError(409, 'Doanh nghiệp không ở trạng thái khóa.');
    }

    await CompanyRepository.updateStatus(companyId, 'ACTIVE');

    await safeAudit({
      userId: adminId,
      action: 'COMPANY_UNLOCKED',
      entityType: 'company',
      entityId: companyId,
      oldValues: { status: company.status },
      newValues: { status: 'ACTIVE' },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminCompanyService.getDetail(companyId);
  }
}
