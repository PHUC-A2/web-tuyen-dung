import type { Transaction } from 'sequelize';
import { ResumeAnalysis } from '@/models';
import type { ResumeAnalysisStatus } from '@/types/enums';

/**
 * Repository cho bảng `resume_analyses` (T06.2/T06.3) — kết quả trích xuất & phân tích CV.
 */

export interface CreateResumeAnalysisInput {
  resumeId: number;
  parserVersion?: string | null;
}

export interface UpdateResumeAnalysisInput {
  status?: ResumeAnalysisStatus;
  extractedText?: string | null;
  extractedData?: object | null;
  confirmedData?: object | null;
  confidenceData?: object | null;
  parserVersion?: string | null;
  errorMessage?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  confirmedAt?: Date | null;
}

export class ResumeAnalysisRepository {
  static create(input: CreateResumeAnalysisInput): Promise<ResumeAnalysis> {
    return ResumeAnalysis.create({
      resumeId: input.resumeId,
      status: 'PENDING',
      parserVersion: input.parserVersion ?? null,
    });
  }

  static findById(id: number): Promise<ResumeAnalysis | null> {
    return ResumeAnalysis.findByPk(id);
  }

  static findLatestByResumeId(resumeId: number): Promise<ResumeAnalysis | null> {
    return ResumeAnalysis.findOne({
      where: { resumeId },
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  static async update(
    id: number,
    input: UpdateResumeAnalysisInput,
    transaction?: Transaction,
  ): Promise<void> {
    await ResumeAnalysis.update(input, { where: { id }, transaction });
  }
}
