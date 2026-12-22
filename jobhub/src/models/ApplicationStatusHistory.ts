import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/**
 * Bảng 24: `application_status_histories` — Lịch sử chuyển trạng thái đơn ứng tuyển.
 * Mọi thay đổi trạng thái phải ghi một bản ghi trong cùng transaction.
 */
export class ApplicationStatusHistory extends Model<
  InferAttributes<ApplicationStatusHistory>,
  InferCreationAttributes<ApplicationStatusHistory>
> {
  declare id: CreationOptional<number>;
  declare applicationId: number;
  declare changedBy: number;
  declare oldStatus: string | null;
  declare newStatus: string;
  declare note: string | null;
  declare createdAt: CreationOptional<Date>;
}

ApplicationStatusHistory.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    applicationId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    changedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    oldStatus: { type: DataTypes.STRING(30), allowNull: true },
    newStatus: { type: DataTypes.STRING(30), allowNull: false },
    note: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'ApplicationStatusHistory',
    tableName: 'application_status_histories',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        fields: ['application_id', 'created_at'],
        name: 'idx_app_status_histories_application_created',
      },
    ],
  },
);
