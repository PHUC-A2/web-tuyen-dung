import { ApiError } from '@/lib/http';
import { sequelize } from '@/lib/database';
import { deleteUploadFile } from '@/lib/upload';
import { hasErrors, validateCompanyInput } from '@/lib/validation';
import { AuditLogRepository, CatalogRepository, CompanyRepository } from '@/repositories';
import { toCompanyDto } from './resumeMappers';
import { NotificationService } from './NotificationService';
import type { CompanyDto } from '@/types/company';
import type { RequestContext } from '@/types/auth';

/**
 * Nghiệp vụ hồ sơ doanh nghiệp (T07.1/T07.2 / UC07).
 * - Mỗi tài khoản Employer quản lý đúng 1 hồ sơ (`owner_user_id` UNIQUE).
 * - BR03: chỉ chủ sở hữu được tạo/sửa — thao tác luôn xác định theo `owner_user_id` của phiên.
 * - BR13: ghi `audit_logs` khi gửi yêu cầu xác minh.
 */
export class CompanyService {
  /** Lấy hồ sơ doanh nghiệp của Employer hiện tại; `null` nếu chưa có (empty state). */
  static async getDetail(userId: number): Promise<CompanyDto | null> {
    const company = await CompanyRepository.findByOwnerUserId(userId);
    return company ? toCompanyDto(company) : null;
  }

  /** T07.1 — tạo mới hoặc cập nhật hồ sơ doanh nghiệp (upsert theo chủ sở hữu). */
  static async save(userId: number, input: Record<string, unknown>): Promise<CompanyDto> {
    const { values, errors } = validateCompanyInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu hồ sơ doanh nghiệp không hợp lệ.', errors);
    }

    const industry = await CatalogRepository.findActiveIndustryById(values.industryId);
    if (!industry) {
      throw new ApiError(422, 'Dữ liệu hồ sơ doanh nghiệp không hợp lệ.', {
        industryId: 'Lĩnh vực hoạt động không tồn tại trong danh mục.',
      });
    }

    const existing = await CompanyRepository.findByOwnerUserId(userId);
    if (existing?.status === 'LOCKED') {
      throw new ApiError(
        403,
        'Doanh nghiệp của bạn đang bị khóa. Mọi thao tác cập nhật hồ sơ tạm thời dừng.',
      );
    }

    // slug/tax_code là duy nhất toàn hệ thống (bỏ qua chính hồ sơ đang cập nhật).
    const slugOwner = await CompanyRepository.findBySlug(values.slug);
    if (slugOwner && slugOwner.id !== existing?.id) {
      throw new ApiError(409, 'Định danh (slug) đã được sử dụng.', {
        slug: 'Định danh này đã tồn tại, vui lòng chọn định danh khác.',
      });
    }

    if (values.taxCode) {
      const taxOwner = await CompanyRepository.findByTaxCode(values.taxCode);
      if (taxOwner && taxOwner.id !== existing?.id) {
        throw new ApiError(409, 'Mã số thuế đã được sử dụng.', {
          taxCode: 'Mã số thuế này đã được đăng ký.',
        });
      }
    }

    const payload = {
      industryId: values.industryId,
      name: values.name,
      slug: values.slug,
      taxCode: values.taxCode,
      description: values.description,
      website: values.website,
      logoUrl: values.logoUrl,
      email: values.email,
      phone: values.phone,
      address: values.address,
      province: values.province,
    };

    if (existing) {
      await CompanyRepository.update(existing.id, payload);
      // Xóa logo cũ trên đĩa khi bị thay thế/gỡ bỏ.
      if (existing.logoUrl && existing.logoUrl !== payload.logoUrl) {
        await deleteUploadFile(existing.logoUrl);
      }
    } else {
      await CompanyRepository.create({ ownerUserId: userId, ...payload });
    }

    return (await CompanyService.getDetail(userId)) as CompanyDto;
  }

  /** T07.2 — gửi yêu cầu xác minh: đưa trạng thái về PENDING và ghi audit_logs (BR13). */
  static async submitVerification(userId: number, context: RequestContext): Promise<CompanyDto> {
    const company = await CompanyRepository.findByOwnerUserId(userId);
    if (!company) {
      throw new ApiError(404, 'Bạn chưa có hồ sơ doanh nghiệp để gửi xác minh.');
    }
    if (company.status === 'LOCKED') {
      throw new ApiError(
        403,
        'Doanh nghiệp của bạn đang bị khóa. Mọi thao tác gửi xác minh tạm thời dừng.',
      );
    }
    if (company.verificationStatus === 'VERIFIED') {
      throw new ApiError(409, 'Hồ sơ doanh nghiệp đã được xác minh.');
    }

    // Xóa dấu vết xác minh cũ (nếu có), đưa về trạng thái chờ xử lý và báo cho admin (T16).
    await sequelize.transaction(async (transaction) => {
      await CompanyRepository.updateVerification(
        company.id,
        {
          verificationStatus: 'PENDING',
          verifiedBy: null,
          verifiedAt: null,
          rejectionReason: null,
        },
        transaction,
      );
      await NotificationService.companyVerificationSubmittedToAdmins(
        company.name,
        company.id,
        transaction,
      );
    });

    try {
      await AuditLogRepository.create({
        userId,
        action: 'COMPANY_VERIFICATION_SUBMITTED',
        entityType: 'company',
        entityId: company.id,
        newValues: { verificationStatus: 'PENDING' },
        ipAddress: context.ipAddress ?? null,
        userAgent: context.userAgent ?? null,
      });
    } catch (error) {
      // Nhật ký không được làm hỏng luồng nghiệp vụ chính.
      console.error('[audit] Không ghi được audit log gửi xác minh:', error);
    }

    return (await CompanyService.getDetail(userId)) as CompanyDto;
  }
}
