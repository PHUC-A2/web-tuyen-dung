import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import type { Skill } from './Skill';

/** Bảng 12: `student_projects` — Dự án và Portfolio của sinh viên. */
export class StudentProject extends Model<
  InferAttributes<StudentProject>,
  InferCreationAttributes<StudentProject>
> {
  declare id: CreationOptional<number>;
  declare studentId: number;
  declare name: string;
  declare description: string | null;
  declare role: string | null;
  declare githubUrl: string | null;
  declare demoUrl: string | null;
  declare imageUrl: string | null;
  declare startDate: string | null;
  declare endDate: string | null;
  declare isFeatured: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  /** Kỹ năng gắn với dự án qua `project_skills` (T05.3). */
  declare skills?: NonAttribute<Skill[]>;
}

StudentProject.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    role: { type: DataTypes.STRING(150), allowNull: true },
    githubUrl: { type: DataTypes.STRING(500), allowNull: true },
    demoUrl: { type: DataTypes.STRING(500), allowNull: true },
    imageUrl: { type: DataTypes.STRING(500), allowNull: true },
    startDate: { type: DataTypes.DATEONLY, allowNull: true },
    endDate: { type: DataTypes.DATEONLY, allowNull: true },
    isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'StudentProject',
    tableName: 'student_projects',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['student_id'], name: 'idx_student_projects_student' }],
  },
);
