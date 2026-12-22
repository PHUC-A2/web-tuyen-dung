import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/**
 * Bảng 21: `matching_configurations` — Cấu hình trọng số & ngưỡng Matching.
 * Mỗi lần cập nhật tạo một `version` mới; chỉ một cấu hình `is_active`.
 */
export class MatchingConfiguration extends Model<
  InferAttributes<MatchingConfiguration>,
  InferCreationAttributes<MatchingConfiguration>
> {
  declare id: CreationOptional<number>;
  declare version: number;
  declare skillWeight: string;
  declare majorWeight: string;
  declare levelWeight: string;
  declare workModeWeight: string;
  declare locationWeight: string;
  declare portfolioWeight: string;
  declare thresholdVeryHigh: string;
  declare thresholdGood: string;
  declare thresholdFair: string;
  declare isActive: CreationOptional<boolean>;
  declare createdBy: number;
  declare createdAt: CreationOptional<Date>;
}

MatchingConfiguration.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    version: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    skillWeight: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    majorWeight: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    levelWeight: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    workModeWeight: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    locationWeight: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    portfolioWeight: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    thresholdVeryHigh: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    thresholdGood: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    thresholdFair: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'MatchingConfiguration',
    tableName: 'matching_configurations',
    underscored: true,
    timestamps: true,
    updatedAt: false,
  },
);
