import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import {
  EXPERIENCE_EMPLOYMENT_TYPES,
  type ExperienceEmploymentType,
} from '@/types/enums';

/** Bảng 11: `student_experiences` — Kinh nghiệm làm việc / thực tập. */
export class StudentExperience extends Model<
  InferAttributes<StudentExperience>,
  InferCreationAttributes<StudentExperience>
> {
  declare id: CreationOptional<number>;
  declare studentId: number;
  declare companyName: string;
  declare position: string;
  declare employmentType: ExperienceEmploymentType;
  declare description: string | null;
  declare startDate: string;
  declare endDate: string | null;
  declare isCurrent: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

StudentExperience.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    companyName: { type: DataTypes.STRING(255), allowNull: false },
    position: { type: DataTypes.STRING(255), allowNull: false },
    employmentType: {
      type: DataTypes.ENUM(...EXPERIENCE_EMPLOYMENT_TYPES),
      allowNull: false,
    },
    description: { type: DataTypes.TEXT, allowNull: true },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    endDate: { type: DataTypes.DATEONLY, allowNull: true },
    isCurrent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'StudentExperience',
    tableName: 'student_experiences',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['student_id'], name: 'idx_student_experiences_student' }],
  },
);
