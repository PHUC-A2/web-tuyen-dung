import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import {
  COMPANY_STATUSES,
  VERIFICATION_STATUSES,
  type CompanyStatus,
  type VerificationStatus,
} from '@/types/enums';

/** Bảng 15: `companies` — Hồ sơ doanh nghiệp & trạng thái xác minh. */
export class Company extends Model<
  InferAttributes<Company>,
  InferCreationAttributes<Company>
> {
  declare id: CreationOptional<number>;
  declare ownerUserId: number;
  declare industryId: number;
  declare name: string;
  declare slug: string;
  declare taxCode: string | null;
  declare description: string | null;
  declare website: string | null;
  declare logoUrl: string | null;
  declare email: string | null;
  declare phone: string | null;
  declare address: string | null;
  declare province: string | null;
  declare verificationStatus: CreationOptional<VerificationStatus>;
  declare status: CreationOptional<CompanyStatus>;
  declare verifiedBy: number | null;
  declare verifiedAt: Date | null;
  declare rejectionReason: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Company.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    ownerUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
    industryId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(255), allowNull: false },
    slug: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    taxCode: { type: DataTypes.STRING(50), allowNull: true, unique: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    website: { type: DataTypes.STRING(500), allowNull: true },
    logoUrl: { type: DataTypes.STRING(500), allowNull: true },
    email: { type: DataTypes.STRING(191), allowNull: true },
    phone: { type: DataTypes.STRING(20), allowNull: true },
    address: { type: DataTypes.STRING(500), allowNull: true },
    province: { type: DataTypes.STRING(100), allowNull: true },
    verificationStatus: {
      type: DataTypes.ENUM(...VERIFICATION_STATUSES),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    status: {
      type: DataTypes.ENUM(...COMPANY_STATUSES),
      allowNull: false,
      defaultValue: 'ACTIVE',
    },
    verifiedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    verifiedAt: { type: DataTypes.DATE(3), allowNull: true },
    rejectionReason: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Company',
    tableName: 'companies',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['verification_status'], name: 'idx_companies_verification_status' },
      { fields: ['status'], name: 'idx_companies_status' },
      { fields: ['industry_id'], name: 'idx_companies_industry' },
    ],
  },
);
