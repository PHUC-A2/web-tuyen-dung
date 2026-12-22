import { Company, Industry } from '@/models';
import type { VerificationStatus } from '@/types/enums';

/**
 * Repository cho bảng `companies` (T07 — hồ sơ doanh nghiệp).
 * Mỗi tài khoản Employer quản lý một hồ sơ (`owner_user_id` UNIQUE).
 */

export interface CreateCompanyInput {
  ownerUserId: number;
  industryId: number;
  name: string;
  slug: string;
  taxCode: string | null;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  province: string | null;
}

export type UpdateCompanyInput = Omit<CreateCompanyInput, 'ownerUserId'>;

export interface UpdateVerificationInput {
  verificationStatus: VerificationStatus;
  verifiedBy?: number | null;
  verifiedAt?: Date | null;
  rejectionReason?: string | null;
}

const INDUSTRY_INCLUDE = [{ model: Industry, as: 'industry', attributes: ['id', 'name'] }];

export class CompanyRepository {
  static findById(id: number): Promise<Company | null> {
    return Company.findByPk(id);
  }

  static findByOwnerUserId(ownerUserId: number): Promise<Company | null> {
    return Company.findOne({ where: { ownerUserId }, include: INDUSTRY_INCLUDE });
  }

  static findBySlug(slug: string): Promise<Company | null> {
    return Company.findOne({ where: { slug }, attributes: ['id'] });
  }

  static findByTaxCode(taxCode: string): Promise<Company | null> {
    return Company.findOne({ where: { taxCode }, attributes: ['id'] });
  }

  static create(input: CreateCompanyInput): Promise<Company> {
    return Company.create(input);
  }

  static async update(id: number, input: UpdateCompanyInput): Promise<void> {
    await Company.update(input, { where: { id } });
  }

  static async updateVerification(id: number, input: UpdateVerificationInput): Promise<void> {
    await Company.update(
      {
        verificationStatus: input.verificationStatus,
        verifiedBy: input.verifiedBy ?? null,
        verifiedAt: input.verifiedAt ?? null,
        rejectionReason: input.rejectionReason ?? null,
      },
      { where: { id } },
    );
  }
}
