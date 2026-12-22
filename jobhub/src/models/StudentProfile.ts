import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { PROFILE_VISIBILITIES, type ProfileVisibility } from '@/types/enums';

/**
 * Bảng 8: `student_profiles` — Hồ sơ cá nhân & định hướng nghề nghiệp.
 * Khóa chính là `user_id` (quan hệ 1–1 với `users`).
 */
export class StudentProfile extends Model<
  InferAttributes<StudentProfile>,
  InferCreationAttributes<StudentProfile>
> {
  declare userId: number;
  declare headline: string | null;
  declare bio: string | null;
  declare address: string | null;
  declare province: string | null;
  declare desiredPosition: string | null;
  declare desiredSalaryMin: string | null;
  declare desiredSalaryMax: string | null;
  declare salaryCurrency: CreationOptional<string>;
  declare profileVisibility: CreationOptional<ProfileVisibility>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

StudentProfile.init(
  {
    userId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: false,
    },
    headline: { type: DataTypes.STRING(255), allowNull: true },
    bio: { type: DataTypes.TEXT, allowNull: true },
    address: { type: DataTypes.STRING(500), allowNull: true },
    province: { type: DataTypes.STRING(100), allowNull: true },
    desiredPosition: { type: DataTypes.STRING(255), allowNull: true },
    desiredSalaryMin: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    desiredSalaryMax: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    salaryCurrency: {
      type: DataTypes.CHAR(3),
      allowNull: false,
      defaultValue: 'VND',
    },
    profileVisibility: {
      type: DataTypes.ENUM(...PROFILE_VISIBILITIES),
      allowNull: false,
      defaultValue: 'EMPLOYERS',
    },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'StudentProfile',
    tableName: 'student_profiles',
    underscored: true,
    timestamps: true,
  },
);
