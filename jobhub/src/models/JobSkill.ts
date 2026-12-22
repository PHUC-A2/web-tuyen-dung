import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import {
  JOB_SKILL_REQUIREMENTS,
  PROFICIENCIES,
  type JobSkillRequirement,
  type Proficiency,
} from '@/types/enums';

/**
 * Bảng 17: `job_skills` — Kỹ năng yêu cầu của tin tuyển dụng.
 * Khóa chính tổ hợp `(job_id, skill_id)`.
 */
export class JobSkill extends Model<
  InferAttributes<JobSkill>,
  InferCreationAttributes<JobSkill>
> {
  declare jobId: number;
  declare skillId: number;
  declare requirementType: JobSkillRequirement;
  declare minProficiency: Proficiency | null;
}

JobSkill.init(
  {
    jobId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
    },
    skillId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
    },
    requirementType: {
      type: DataTypes.ENUM(...JOB_SKILL_REQUIREMENTS),
      allowNull: false,
      defaultValue: 'REQUIRED',
    },
    minProficiency: {
      type: DataTypes.ENUM(...PROFICIENCIES),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'JobSkill',
    tableName: 'job_skills',
    underscored: true,
    timestamps: false,
    indexes: [{ fields: ['skill_id', 'job_id'], name: 'idx_job_skills_skill_job' }],
  },
);
