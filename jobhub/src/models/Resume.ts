import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { RESUME_SOURCE_TYPES, RESUME_STATUSES, type ResumeSourceType, type ResumeStatus } from '@/types/enums';

/** Bảng 19: `resumes` — CV tạo trực tuyến (`BUILT`) hoặc tải lên (`UPLOADED`). */
export class Resume extends Model<InferAttributes<Resume>, InferCreationAttributes<Resume>> {
  declare id: CreationOptional<number>;
  declare studentId: number;
  declare title: string;
  declare sourceType: ResumeSourceType;
  declare originalFileUrl: string | null;
  declare generatedFileUrl: string | null;
  declare contentJson: object | null;
  declare isDefault: CreationOptional<boolean>;
  declare status: CreationOptional<ResumeStatus>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Resume.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    sourceType: { type: DataTypes.ENUM(...RESUME_SOURCE_TYPES), allowNull: false },
    originalFileUrl: { type: DataTypes.STRING(500), allowNull: true },
    generatedFileUrl: { type: DataTypes.STRING(500), allowNull: true },
    contentJson: { type: DataTypes.JSON, allowNull: true },
    isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    status: {
      type: DataTypes.ENUM(...RESUME_STATUSES),
      allowNull: false,
      defaultValue: 'ACTIVE',
    },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Resume',
    tableName: 'resumes',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['student_id'], name: 'idx_resumes_student' },
      { fields: ['student_id', 'is_default'], name: 'idx_resumes_student_default' },
    ],
  },
);
