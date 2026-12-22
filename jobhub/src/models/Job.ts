import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import {
  JOB_EMPLOYMENT_TYPES,
  JOB_LEVELS,
  JOB_STATUSES,
  WORK_MODES,
  type JobEmploymentType,
  type JobLevel,
  type JobStatus,
  type WorkMode,
} from '@/types/enums';

/** Bảng 16: `jobs` — Tin tuyển dụng. */
export class Job extends Model<InferAttributes<Job>, InferCreationAttributes<Job>> {
  declare id: CreationOptional<number>;
  declare companyId: number;
  declare createdBy: number;
  declare title: string;
  declare slug: string;
  declare description: string;
  declare requirements: string | null;
  declare benefits: string | null;
  declare industryId: number;
  declare employmentType: JobEmploymentType;
  declare jobLevel: JobLevel;
  declare workMode: WorkMode;
  declare salaryMin: string | null;
  declare salaryMax: string | null;
  declare salaryCurrency: CreationOptional<string>;
  declare isSalaryNegotiable: CreationOptional<boolean>;
  declare quantity: CreationOptional<number>;
  declare location: string | null;
  declare province: string | null;
  declare deadline: string;
  declare status: CreationOptional<JobStatus>;
  declare reviewedBy: number | null;
  declare reviewedAt: Date | null;
  declare rejectionReason: string | null;
  declare publishedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Job.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    companyId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    slug: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT('long'), allowNull: false },
    requirements: { type: DataTypes.TEXT('long'), allowNull: true },
    benefits: { type: DataTypes.TEXT('long'), allowNull: true },
    industryId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    employmentType: {
      type: DataTypes.ENUM(...JOB_EMPLOYMENT_TYPES),
      allowNull: false,
    },
    jobLevel: { type: DataTypes.ENUM(...JOB_LEVELS), allowNull: false },
    workMode: { type: DataTypes.ENUM(...WORK_MODES), allowNull: false },
    salaryMin: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    salaryMax: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    salaryCurrency: { type: DataTypes.CHAR(3), allowNull: false, defaultValue: 'VND' },
    isSalaryNegotiable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    quantity: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 1 },
    location: { type: DataTypes.STRING(500), allowNull: true },
    province: { type: DataTypes.STRING(100), allowNull: true },
    deadline: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.ENUM(...JOB_STATUSES),
      allowNull: false,
      defaultValue: 'DRAFT',
    },
    reviewedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    reviewedAt: { type: DataTypes.DATE(3), allowNull: true },
    rejectionReason: { type: DataTypes.TEXT, allowNull: true },
    publishedAt: { type: DataTypes.DATE(3), allowNull: true },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Job',
    tableName: 'jobs',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['company_id', 'status'], name: 'idx_jobs_company_status' },
      { fields: ['status', 'deadline'], name: 'idx_jobs_status_deadline' },
      { fields: ['industry_id'], name: 'idx_jobs_industry' },
      { fields: ['province'], name: 'idx_jobs_province' },
      { fields: ['job_level'], name: 'idx_jobs_job_level' },
      // Tìm kiếm từ khóa toàn văn (T09): FULLTEXT cho title + description.
      { fields: ['title', 'description'], name: 'ft_jobs_title_description', type: 'FULLTEXT' },
    ],
  },
);
