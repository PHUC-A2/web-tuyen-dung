import {
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/**
 * Bảng 13: `project_skills` — Bảng trung gian nhiều-nhiều giữa dự án và kỹ năng.
 * Khóa chính tổ hợp `(project_id, skill_id)`, không dùng timestamps.
 */
export class ProjectSkill extends Model<
  InferAttributes<ProjectSkill>,
  InferCreationAttributes<ProjectSkill>
> {
  declare projectId: number;
  declare skillId: number;
}

ProjectSkill.init(
  {
    projectId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
    },
    skillId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
    },
  },
  {
    sequelize,
    modelName: 'ProjectSkill',
    tableName: 'project_skills',
    underscored: true,
    timestamps: false,
    indexes: [{ fields: ['skill_id', 'project_id'], name: 'idx_project_skills_skill_project' }],
  },
);
