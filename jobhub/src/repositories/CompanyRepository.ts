import { Op, type IncludeOptions, type Transaction, type WhereOptions } from 'sequelize';
import { Company, Industry, User } from '@/models';
import type { CompanyStatus, VerificationStatus } from '@/types/enums';
import type { AdminCompanyListQuery } from '@/types/admin';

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

/** Chủ sở hữu hồ sơ (tài khoản Employer) — dùng cho danh sách/chi tiết phía admin. */
const OWNER_INCLUDE: IncludeOptions = {
  model: User,
  as: 'owner',
  attributes: ['id', 'fullName', 'email'],
};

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

  static async updateVerification(
    id: number,
    input: UpdateVerificationInput,
    transaction?: Transaction,
  ): Promise<void> {
    await Company.update(
      {
        verificationStatus: input.verificationStatus,
        verifiedBy: input.verifiedBy ?? null,
        verifiedAt: input.verifiedAt ?? null,
        rejectionReason: input.rejectionReason ?? null,
      },
      { where: { id }, transaction },
    );
  }

  static async updateStatus(
    id: number,
    status: CompanyStatus,
    transaction?: Transaction,
  ): Promise<void> {
    await Company.update({ status }, { where: { id }, transaction });
  }

  /* ---------------------------------------------------------------------- */
  /* T17.2 — Xác minh doanh nghiệp (UC21)                                   */
  /* ---------------------------------------------------------------------- */

  /** Danh sách doanh nghiệp cho admin: lọc theo trạng thái xác minh và tìm theo tên/MST/email. */
  static list(query: AdminCompanyListQuery): Promise<{ rows: Company[]; count: number }> {
    const conditions: WhereOptions[] = [];
    if (query.verificationStatus) conditions.push({ verificationStatus: query.verificationStatus });
    if (query.keyword) {
      const pattern = `%${query.keyword}%`;
      conditions.push({
        [Op.or]: [
          { name: { [Op.like]: pattern } },
          { taxCode: { [Op.like]: pattern } },
          { email: { [Op.like]: pattern } },
        ],
      });
    }

    return Company.findAndCountAll({
      where: conditions.length > 0 ? { [Op.and]: conditions } : {},
      include: [...INDUSTRY_INCLUDE, OWNER_INCLUDE],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      distinct: true,
    });
  }

  /** Chi tiết hồ sơ doanh nghiệp kèm lĩnh vực và chủ sở hữu (dùng cho trang duyệt của admin). */
  static findDetailById(id: number): Promise<Company | null> {
    return Company.findByPk(id, { include: [...INDUSTRY_INCLUDE, OWNER_INCLUDE] });
  }
}
