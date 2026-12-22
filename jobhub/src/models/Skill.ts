import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { SKILL_CATEGORIES, type SkillCategory } from '@/types/enums';

/** Bảng 6: `skills` — Danh mục kỹ năng (TECHNICAL / SOFT / LANGUAGE). */
export class Skill extends Model<InferAttributes<Skill>, InferCreationAttributes<Skill>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare category: SkillCategory;
  declare description: string | null;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
}

Skill.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM(...SKILL_CATEGORIES),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Skill',
    tableName: 'skills',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['name', 'category'], name: 'idx_skills_name_category' },
      { fields: ['is_active'], name: 'idx_skills_is_active' },
    ],
  },
);
