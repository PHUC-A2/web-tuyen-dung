import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types/enums';

/**
 * Bảng 23: `applications` — Đơn ứng tuyển.
 * Ràng buộc UNIQUE `(job_id, student_id)`; dùng `applied_at` thay cho `created_at`.
 */
export class Application extends Model<
  InferAttributes<Application>,
  InferCreationAttributes<Application>
> {
  declare id: CreationOptional<number>;
  declare jobId: number;
  declare studentId: number;
  declare resumeId: number | null;
  declare coverLetter: string | null;
  declare status: CreationOptional<ApplicationStatus>;
  declare appliedAt: Date;
  declare updatedAt: CreationOptional<Date>;
}

Application.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    jobId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    resumeId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    coverLetter: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM(...APPLICATION_STATUSES),
      allowNull: false,
      defaultValue: 'SUBMITTED',
    },
    appliedAt: { type: DataTypes.DATE(3), allowNull: false },
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Application',
    tableName: 'applications',
    underscored: true,
    timestamps: true,
    createdAt: false,
    indexes: [
      { unique: true, fields: ['job_id', 'student_id'], name: 'uq_applications_job_student' },
      { fields: ['job_id', 'status'], name: 'idx_applications_job_status' },
      { fields: ['student_id', 'applied_at'], name: 'idx_applications_student_applied' },
    ],
  },
);
