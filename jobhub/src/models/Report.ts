import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import {
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  type ReportStatus,
  type ReportTargetType,
} from '@/types/enums';

/**
 * Bảng 28: `reports` — Báo cáo vi phạm.
 * `target_type` + `target_id` xác định đối tượng bị báo cáo (không dùng FK cứng).
 */
export class Report extends Model<InferAttributes<Report>, InferCreationAttributes<Report>> {
  declare id: CreationOptional<number>;
  declare reporterUserId: number;
  declare targetType: ReportTargetType;
  declare targetId: number;
  declare reason: string;
  declare description: string | null;
  declare status: CreationOptional<ReportStatus>;
  declare handledBy: number | null;
  declare resolutionNote: string | null;
  declare handledAt: Date | null;
  declare createdAt: CreationOptional<Date>;
}

Report.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    reporterUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    targetType: { type: DataTypes.ENUM(...REPORT_TARGET_TYPES), allowNull: false },
    targetId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    reason: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM(...REPORT_STATUSES),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    handledBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    resolutionNote: { type: DataTypes.TEXT, allowNull: true },
    handledAt: { type: DataTypes.DATE(3), allowNull: true },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Report',
    tableName: 'reports',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['status', 'created_at'], name: 'idx_reports_status_created' },
      { fields: ['target_type', 'target_id'], name: 'idx_reports_target' },
    ],
  },
);
