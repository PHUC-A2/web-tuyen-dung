import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import type { Major } from './Major';
import type { University } from './University';

/** Bảng 9: `student_educations` — Quá trình học vấn của sinh viên. */
export class StudentEducation extends Model<
  InferAttributes<StudentEducation>,
  InferCreationAttributes<StudentEducation>
> {
  declare id: CreationOptional<number>;
  declare studentId: number;
  declare universityId: number;
  declare majorId: number;
  declare degree: string | null;
  declare studyYear: number | null;
  declare startYear: number;
  declare endYear: number | null;
  declare isCurrent: CreationOptional<boolean>;
  declare description: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  /** Quan hệ kèm theo khi truy vấn `include` (T04.2). */
  declare university?: NonAttribute<University>;
  declare major?: NonAttribute<Major>;
}

StudentEducation.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    universityId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    majorId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    degree: { type: DataTypes.STRING(100), allowNull: true },
    studyYear: { type: DataTypes.TINYINT.UNSIGNED, allowNull: true },
    startYear: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
    endYear: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
    isCurrent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'StudentEducation',
    tableName: 'student_educations',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['student_id'], name: 'idx_student_educations_student' },
      {
        fields: ['university_id', 'major_id'],
        name: 'idx_student_educations_university_major',
      },
    ],
  },
);
