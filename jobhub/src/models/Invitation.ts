import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { INVITATION_STATUSES, type InvitationStatus } from '@/types/enums';

/**
 * Bảng 25: `invitations` — Lời mời ứng tuyển từ doanh nghiệp.
 * Lời mời luôn gắn với một tin tuyển dụng cụ thể.
 */
export class Invitation extends Model<
  InferAttributes<Invitation>,
  InferCreationAttributes<Invitation>
> {
  declare id: CreationOptional<number>;
  declare jobId: number;
  declare studentId: number;
  declare employerUserId: number;
  declare message: string | null;
  declare status: CreationOptional<InvitationStatus>;
  declare expiresAt: Date | null;
  declare respondedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Invitation.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    jobId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    employerUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM(...INVITATION_STATUSES),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    expiresAt: { type: DataTypes.DATE(3), allowNull: true },
    respondedAt: { type: DataTypes.DATE(3), allowNull: true },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Invitation',
    tableName: 'invitations',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['student_id', 'status'], name: 'idx_invitations_student_status' },
      { fields: ['employer_user_id', 'status'], name: 'idx_invitations_employer_status' },
      { fields: ['job_id', 'student_id'], name: 'idx_invitations_job_student' },
    ],
  },
);
