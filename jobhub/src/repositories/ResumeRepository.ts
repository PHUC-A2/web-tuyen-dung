import type { IncludeOptions, Order, Transaction } from 'sequelize';
import { Resume, ResumeAnalysis } from '@/models';
import type { ResumeSourceType, ResumeStatus } from '@/types/enums';

/**
 * Repository cho bảng `resumes` (T06.1 — CV Builder).
 * Kèm theo bản phân tích mới nhất để hiển thị trạng thái xử lý trên danh sách.
 */

export interface CreateResumeInput {
  studentId: number;
  title: string;
  sourceType: ResumeSourceType;
  originalFileUrl?: string | null;
  generatedFileUrl?: string | null;
  contentJson?: object | null;
  isDefault?: boolean;
}

export interface UpdateResumeInput {
  title?: string;
  contentJson?: object | null;
  generatedFileUrl?: string | null;
  isDefault?: boolean;
  status?: ResumeStatus;
}

const LATEST_ANALYSIS_INCLUDE: IncludeOptions[] = [
  {
    model: ResumeAnalysis,
    as: 'analyses',
    separate: true,
    limit: 1,
    order: [['createdAt', 'DESC']] as Order,
  },
];

export class ResumeRepository {
  static listByStudent(studentId: number, status: ResumeStatus = 'ACTIVE'): Promise<Resume[]> {
    return Resume.findAll({
      where: { studentId, status },
      include: LATEST_ANALYSIS_INCLUDE,
      order: [
        ['isDefault', 'DESC'],
        ['updatedAt', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  static findById(id: number): Promise<Resume | null> {
    return Resume.findByPk(id, { include: LATEST_ANALYSIS_INCLUDE });
  }

  static create(input: CreateResumeInput, transaction?: Transaction): Promise<Resume> {
    return Resume.create(
      {
        studentId: input.studentId,
        title: input.title,
        sourceType: input.sourceType,
        originalFileUrl: input.originalFileUrl ?? null,
        generatedFileUrl: input.generatedFileUrl ?? null,
        contentJson: input.contentJson ?? null,
        isDefault: input.isDefault ?? false,
      },
      { transaction },
    );
  }

  static async update(id: number, input: UpdateResumeInput, transaction?: Transaction): Promise<void> {
    await Resume.update(input, { where: { id }, transaction });
  }

  /** Bỏ cờ mặc định của tất cả CV khác của sinh viên (đảm bảo chỉ 1 CV mặc định). */
  static async clearDefault(studentId: number, transaction?: Transaction): Promise<void> {
    await Resume.update({ isDefault: false }, { where: { studentId, isDefault: true }, transaction });
  }

  /**
   * Ẩn CV khỏi danh sách (không xóa vật lý dữ liệu nghiệp vụ) và gỡ liên kết tới
   * các tệp đã xóa trên đĩa (CV tải lên gốc + PDF đã xuất).
   */
  static async archive(id: number): Promise<void> {
    await Resume.update(
      { status: 'ARCHIVED', isDefault: false, originalFileUrl: null, generatedFileUrl: null },
      { where: { id } },
    );
  }
}
