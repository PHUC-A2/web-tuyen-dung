import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { PROFICIENCIES, type Proficiency } from '@/types/enums';

/**
 * Bảng 10: `student_skills` — Kỹ năng của sinh viên.
 * Ràng buộc UNIQUE `(student_id, skill_id)`.
 */
export class StudentSkill extends Model<
  InferAttributes<StudentSkill>,
  InferCreationAttributes<StudentSkill>
> {
  declare id: CreationOptional<number>;
  declare studentId: number;
  declare skillId: number;
  declare proficiency: Proficiency;
  declare yearsExperience: CreationOptional<string>;
  declare createdAt: CreationOptional<Date>;
}

StudentSkill.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    skillId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    proficiency: {
      type: DataTypes.ENUM(...PROFICIENCIES),
      allowNull: false,
    },
    yearsExperience: {
      type: DataTypes.DECIMAL(4, 1),
      allowNull: false,
      defaultValue: 0,
    },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'StudentSkill',
    tableName: 'student_skills',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        unique: true,
        fields: ['student_id', 'skill_id'],
        name: 'uq_student_skills_student_skill',
      },
      { fields: ['skill_id', 'student_id'], name: 'idx_student_skills_skill_student' },
    ],
  },
);
