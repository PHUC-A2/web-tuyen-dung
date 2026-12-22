import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from '@/lib/http';
import { deleteUploadFile } from '@/lib/upload';
import { generateResumePdf } from '@/lib/resume-pdf';
import { hasErrors, validateResumeInput } from '@/lib/validation';
import { sequelize } from '@/lib/database';
import {
  ResumeRepository,
  StudentEducationRepository,
  StudentExperienceRepository,
  StudentProfileRepository,
  StudentProjectRepository,
  StudentSkillRepository,
  UserRepository,
} from '@/repositories';
import { toResumeDto } from './resumeMappers';
import type { Resume } from '@/models';
import type {
  ResumeContentDto,
  ResumeDto,
} from '@/types/resume';

/**
 * Nghiệp vụ CV Builder (T06.1 / UC05).
 * - Sinh nội dung CV từ dữ liệu hồ sơ sinh viên.
 * - CRUD CV tạo trực tuyến (`source_type=BUILT`), ràng buộc chỉ 1 CV mặc định.
 * - Xuất PDF (`generated_file_url`) bằng `pdfkit` với font Unicode.
 * - BR06: đây là dữ liệu do sinh viên trực tiếp tạo/sửa, không liên quan tới
 *   luồng xác nhận dữ liệu trích xuất.
 */
export class ResumeService {
  static async list(userId: number): Promise<ResumeDto[]> {
    const resumes = await ResumeRepository.listByStudent(userId);
    return resumes.map(toResumeDto);
  }

  static async getDetail(userId: number, id: number): Promise<ResumeDto> {
    const resume = await ResumeService.findOwned(userId, id);
    return toResumeDto(resume);
  }

  private static async findOwned(userId: number, id: number): Promise<Resume> {
    const resume = await ResumeRepository.findById(id);
    if (!resume || resume.studentId !== userId) {
      throw new ApiError(404, 'Không tìm thấy CV.');
    }
    return resume;
  }

  private static formatYearRange(startYear: number | null, endYear: number | null, isCurrent: boolean): string {
    const start = startYear ? String(startYear) : '';
    const end = isCurrent ? 'nay' : endYear ? String(endYear) : '';
    if (!start && !end) return '';
    return `${start || '?'} - ${end || '?'}`;
  }

  private static formatMonthRange(startDate: string | null, endDate: string | null, isCurrent: boolean): string {
    const format = (value: string | null): string => {
      if (!value) return '';
      const [year, month] = value.split('-');
      return month ? `${month}/${year}` : year ?? '';
    };
    const start = format(startDate);
    const end = isCurrent ? 'nay' : format(endDate);
    if (!start && !end) return '';
    return `${start || '?'} - ${end || '?'}`;
  }

  /** T06.1 — sinh nội dung CV từ hồ sơ sinh viên (dùng để xem trước & chỉnh sửa). */
  static async buildContentFromProfile(userId: number): Promise<ResumeContentDto> {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'Không tìm thấy người dùng.');
    }

    const [profile, educations, skills, experiences, projects] = await Promise.all([
      StudentProfileRepository.findByUserId(userId),
      StudentEducationRepository.listByStudent(userId),
      StudentSkillRepository.listByStudent(userId),
      StudentExperienceRepository.listByStudent(userId),
      StudentProjectRepository.listByStudent(userId),
    ]);

    return {
      template: 'CLASSIC',
      fullName: user.fullName,
      headline: profile?.headline ?? null,
      email: user.email,
      phone: user.phone,
      address: profile?.address ?? profile?.province ?? null,
      summary: profile?.bio ?? null,
      skills: skills.map((item) => item.skill?.name ?? '').filter(Boolean),
      educations: educations.map((item) => ({
        school: item.university?.name ?? '',
        major: item.major?.name ?? '',
        degree: item.degree,
        period: ResumeService.formatYearRange(item.startYear, item.endYear, item.isCurrent),
      })),
      experiences: experiences.map((item) => ({
        company: item.companyName,
        position: item.position,
        period: ResumeService.formatMonthRange(item.startDate, item.endDate, item.isCurrent),
        description: item.description,
      })),
      projects: projects.map((item) => ({
        name: item.name,
        role: item.role,
        description: item.description,
      })),
    };
  }

  static async create(userId: number, input: Record<string, unknown>): Promise<ResumeDto> {
    const { values, errors } = validateResumeInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu CV không hợp lệ.', errors);
    }

    const existing = await ResumeRepository.listByStudent(userId);
    // CV đầu tiên luôn là CV mặc định.
    const isDefault = values.isDefault || existing.length === 0;

    const created = await sequelize.transaction(async (transaction) => {
      if (isDefault) await ResumeRepository.clearDefault(userId, transaction);
      return ResumeRepository.create(
        {
          studentId: userId,
          title: values.title,
          sourceType: 'BUILT',
          contentJson: values.content,
          isDefault,
        },
        transaction,
      );
    });

    return toResumeDto(created);
  }

  static async update(userId: number, id: number, input: Record<string, unknown>): Promise<ResumeDto> {
    await ResumeService.findOwned(userId, id);

    const { values, errors } = validateResumeInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu CV không hợp lệ.', errors);
    }

    await sequelize.transaction(async (transaction) => {
      if (values.isDefault) await ResumeRepository.clearDefault(userId, transaction);
      await ResumeRepository.update(
        id,
        { title: values.title, contentJson: values.content, isDefault: values.isDefault },
        transaction,
      );
    });

    return ResumeService.getDetail(userId, id);
  }

  /** Đặt một CV làm mặc định (đảm bảo chỉ 1 CV mặc định). */
  static async setDefault(userId: number, id: number): Promise<ResumeDto> {
    await ResumeService.findOwned(userId, id);

    await sequelize.transaction(async (transaction) => {
      await ResumeRepository.clearDefault(userId, transaction);
      await ResumeRepository.update(id, { isDefault: true }, transaction);
    });

    return ResumeService.getDetail(userId, id);
  }

  static async remove(userId: number, id: number): Promise<void> {
    const resume = await ResumeService.findOwned(userId, id);
    await ResumeRepository.archive(id);
    // Xóa tệp vật lý trên đĩa: CV tải lên gốc và PDF đã xuất (nếu có).
    await Promise.all([
      deleteUploadFile(resume.originalFileUrl),
      deleteUploadFile(resume.generatedFileUrl),
    ]);
  }

  /** T06.1 — xuất PDF từ `content_json`, lưu tệp và cập nhật `generated_file_url`. */
  static async exportPdf(userId: number, id: number): Promise<ResumeDto> {
    const resume = await ResumeService.findOwned(userId, id);
    const content = (resume.contentJson as ResumeContentDto | null) ?? null;
    if (!content) {
      throw new ApiError(422, 'CV chưa có nội dung để xuất PDF. Vui lòng tạo CV từ hồ sơ trước.');
    }

    const buffer = await generateResumePdf(content);

    const directory = path.join(process.cwd(), 'public', 'uploads', 'resumes');
    await mkdir(directory, { recursive: true });
    const fileName = `${randomUUID()}.pdf`;
    await writeFile(path.join(directory, fileName), buffer);

    const generatedFileUrl = `/uploads/resumes/${fileName}`;
    await ResumeRepository.update(id, { generatedFileUrl });

    // Dọn PDF của lần xuất trước để không tồn đọng tệp cũ trên đĩa.
    if (resume.generatedFileUrl && resume.generatedFileUrl !== generatedFileUrl) {
      await deleteUploadFile(resume.generatedFileUrl);
    }

    return ResumeService.getDetail(userId, id);
  }
}
