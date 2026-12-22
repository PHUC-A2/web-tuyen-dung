import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/**
 * Bảng 22: `matching_results` — Điểm phù hợp theo cặp sinh viên – tin tuyển dụng.
 * Ràng buộc UNIQUE `(student_id, job_id, config_id)`.
 */
export class MatchingResult extends Model<
  InferAttributes<MatchingResult>,
  InferCreationAttributes<MatchingResult>
> {
  declare id: CreationOptional<number>;
  declare studentId: number;
  declare jobId: number;
  declare configId: number;
  declare totalScore: string;
  declare skillScore: string;
  declare majorScore: string;
  declare levelScore: string;
  declare workModeScore: string;
  declare locationScore: string;
  declare portfolioScore: string;
  declare explanation: object | null;
  declare calculatedAt: Date;
}

MatchingResult.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    jobId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    configId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    totalScore: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    skillScore: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    majorScore: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    levelScore: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    workModeScore: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    locationScore: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    portfolioScore: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    explanation: { type: DataTypes.JSON, allowNull: true },
    calculatedAt: { type: DataTypes.DATE(3), allowNull: false },
  },
  {
    sequelize,
    modelName: 'MatchingResult',
    tableName: 'matching_results',
    underscored: true,
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['student_id', 'job_id', 'config_id'],
        name: 'uq_matching_results_student_job_config',
      },
      { fields: ['student_id', 'total_score'], name: 'idx_matching_results_student_score' },
      { fields: ['job_id', 'total_score'], name: 'idx_matching_results_job_score' },
    ],
  },
);
