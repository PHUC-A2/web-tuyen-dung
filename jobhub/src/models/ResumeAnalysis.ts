import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { RESUME_ANALYSIS_STATUSES, type ResumeAnalysisStatus } from '@/types/enums';

/** Bảng 20: `resume_analyses` — Kết quả trích xuất & phân tích CV. */
export class ResumeAnalysis extends Model<
  InferAttributes<ResumeAnalysis>,
  InferCreationAttributes<ResumeAnalysis>
> {
  declare id: CreationOptional<number>;
  declare resumeId: number;
  declare status: ResumeAnalysisStatus;
  declare extractedText: string | null;
  declare extractedData: object | null;
  declare confirmedData: object | null;
  declare confidenceData: object | null;
  declare parserVersion: string | null;
  declare errorMessage: string | null;
  declare startedAt: Date | null;
  declare completedAt: Date | null;
  declare confirmedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
}

ResumeAnalysis.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    resumeId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    status: {
      type: DataTypes.ENUM(...RESUME_ANALYSIS_STATUSES),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    extractedText: { type: DataTypes.TEXT('long'), allowNull: true },
    extractedData: { type: DataTypes.JSON, allowNull: true },
    confirmedData: { type: DataTypes.JSON, allowNull: true },
    confidenceData: { type: DataTypes.JSON, allowNull: true },
    parserVersion: { type: DataTypes.STRING(50), allowNull: true },
    errorMessage: { type: DataTypes.TEXT, allowNull: true },
    startedAt: { type: DataTypes.DATE(3), allowNull: true },
    completedAt: { type: DataTypes.DATE(3), allowNull: true },
    confirmedAt: { type: DataTypes.DATE(3), allowNull: true },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'ResumeAnalysis',
    tableName: 'resume_analyses',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [{ fields: ['resume_id', 'created_at'], name: 'idx_resume_analyses_resume_created' }],
  },
);
