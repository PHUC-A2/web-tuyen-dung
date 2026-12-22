import {
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { JOB_MAJOR_RELEVANCES, type JobMajorRelevance } from '@/types/enums';

/**
 * Bảng 18: `job_majors` — Ngành học phù hợp với tin tuyển dụng.
 * Khóa chính tổ hợp `(job_id, major_id)`.
 */
export class JobMajor extends Model<
  InferAttributes<JobMajor>,
  InferCreationAttributes<JobMajor>
> {
  declare jobId: number;
  declare majorId: number;
  declare relevance: JobMajorRelevance;
}

JobMajor.init(
  {
    jobId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
    },
    majorId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
    },
    relevance: {
      type: DataTypes.ENUM(...JOB_MAJOR_RELEVANCES),
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'JobMajor',
    tableName: 'job_majors',
    underscored: true,
    timestamps: false,
    indexes: [{ fields: ['major_id', 'job_id'], name: 'idx_job_majors_major_job' }],
  },
);
