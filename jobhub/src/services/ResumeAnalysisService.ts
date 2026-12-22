import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from '@/lib/http';
import { sequelize } from '@/lib/database';
import { saveCvUpload } from '@/lib/upload';
import {
  RESUME_PARSER_VERSION,
  extractResumeText,
  parseResumeText,
  type ResumeFileExtension,
} from '@/lib/resume-extract';
import { hasErrors, validateResumeConfirmInput } from '@/lib/validation';
import {
  CatalogRepository,
  ResumeAnalysisRepository,
  ResumeRepository,
  StudentEducationRepository,
  StudentExperienceRepository,
  StudentProjectRepository,
  StudentSkillRepository,
} from '@/repositories';
import { toResumeAnalysisDto, toResumeContentFromExtracted, toResumeDto } from './resumeMappers';
import type { Resume, ResumeAnalysis } from '@/models';
import type {
  ResumeAnalysisDto,
  ResumeConfirmResultDto,
  ResumeExtractedData,
  ResumeUploadResultDto,
} from '@/types/resume';

/**
 * Nghiệp vụ tải lên & xác nhận dữ liệu trích xuất từ CV (T06.2/T06.3 / UC06).
 *
 * - UC06.1 (tải lên): lưu tệp PDF/DOCX, tạo CV `source_type=UPLOADED` và chạy
 *   trích xuất văn bản + phân tích Heuristic → `resume_analyses`.
 * - UC06.2 (xem kết quả): trả về bản phân tích mới nhất kèm dữ liệu & điểm tin cậy.
 * - UC06.3 (xác nhận — BR06): chỉ ghi dữ liệu vào hồ sơ sinh viên SAU khi xác nhận.
 */
export class ResumeAnalysisService {
  /** Luồng UC06.1 — tải CV lên, tự động phân tích và trả về kết quả. */
  static async upload(userId: number, file: File): Promise<ResumeUploadResultDto> {
    const saved = await saveCvUpload(file, 'resumes');
    const existing = await ResumeRepository.listByStudent(userId);

    const resume = await ResumeRepository.create({
      studentId: userId,
      title: saved.originalName || 'CV tải lên',
      sourceType: 'UPLOADED',
      originalFileUrl: saved.url,
      // CV đầu tiên của sinh viên luôn là CV mặc định.
      isDefault: existing.length === 0,
    });

    const buffer = await readFile(ResumeAnalysisService.publicPath(saved.url));
    const analysis = await ResumeAnalysisService.runAnalysis(resume.id, buffer, saved.extension);

    // Đọc lại để DTO phản ánh `content_json` vừa được chuẩn hóa từ dữ liệu trích xuất.
    const refreshed = await ResumeRepository.findById(resume.id);
    return { resume: toResumeDto(refreshed ?? resume), analysis: toResumeAnalysisDto(analysis) };
  }

  /** Chạy lại phân tích cho một CV đã tải lên (tạo bản phân tích mới, giữ lịch sử). */
  static async analyze(userId: number, resumeId: number): Promise<ResumeAnalysisDto> {
    const resume = await ResumeAnalysisService.findOwned(userId, resumeId);
    if (!resume.originalFileUrl) {
      throw new ApiError(422, 'CV này không có tệp đính kèm để phân tích.');
    }

    const extension: ResumeFileExtension = resume.originalFileUrl.endsWith('.docx') ? 'docx' : 'pdf';
    const buffer = await readFile(ResumeAnalysisService.publicPath(resume.originalFileUrl));
    const analysis = await ResumeAnalysisService.runAnalysis(resume.id, buffer, extension);

    return toResumeAnalysisDto(analysis);
  }

  /** UC06.2 — lấy bản phân tích mới nhất của CV. */
  static async getAnalysis(userId: number, resumeId: number): Promise<ResumeAnalysisDto> {
    await ResumeAnalysisService.findOwned(userId, resumeId);
    const analysis = await ResumeAnalysisRepository.findLatestByResumeId(resumeId);
    if (!analysis) {
      throw new ApiError(404, 'CV chưa có bản phân tích nào.');
    }
    return toResumeAnalysisDto(analysis);
  }

  /** UC06.3 (BR06) — xác nhận & ghi dữ liệu trích xuất vào hồ sơ sinh viên. */
  static async confirm(
    userId: number,
    resumeId: number,
    input: Record<string, unknown>,
  ): Promise<ResumeConfirmResultDto> {
    await ResumeAnalysisService.findOwned(userId, resumeId);
    const analysis = await ResumeAnalysisRepository.findLatestByResumeId(resumeId);
    if (!analysis) {
      throw new ApiError(404, 'CV chưa có bản phân tích để xác nhận.');
    }
    if (analysis.status !== 'COMPLETED') {
      throw new ApiError(409, 'Chỉ có thể xác nhận khi kết quả phân tích đã hoàn tất.');
    }

    const { values, errors } = validateResumeConfirmInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu xác nhận không hợp lệ.', errors);
    }

    const confirmedData: ResumeExtractedData = values.confirmedData;
    const skipped: string[] = [];
    const applied = { education: 0, skill: 0, experience: 0, project: 0 };

    await sequelize.transaction(async (transaction) => {
      // --- Học vấn: cần khớp danh mục trường & ngành và có năm bắt đầu ---
      for (const education of confirmedData.educations) {
        const label = `${education.school || '?'} - ${education.major || '?'}`;
        if (!education.school || !education.major) {
          skipped.push(`Học vấn "${label}": thiếu tên trường hoặc ngành.`);
          continue;
        }
        if (education.startYear === null) {
          skipped.push(`Học vấn "${label}": thiếu năm bắt đầu.`);
          continue;
        }
        const [university, major] = await Promise.all([
          CatalogRepository.findActiveUniversityByName(education.school),
          CatalogRepository.findActiveMajorByName(education.major),
        ]);
        if (!university || !major) {
          skipped.push(`Học vấn "${label}": không khớp danh mục trường/ngành.`);
          continue;
        }
        if (education.isCurrent) {
          await StudentEducationRepository.clearCurrent(userId, undefined, transaction);
        }
        await StudentEducationRepository.create(
          {
            studentId: userId,
            universityId: university.id,
            majorId: major.id,
            degree: education.degree,
            studyYear: null,
            startYear: education.startYear,
            endYear: education.isCurrent ? null : education.endYear,
            isCurrent: education.isCurrent,
            description: null,
          },
          transaction,
        );
        applied.education += 1;
      }

      // --- Kỹ năng: chỉ nhận kỹ năng có trong danh mục và chưa tồn tại ở hồ sơ ---
      for (const skill of confirmedData.skills) {
        const catalogSkill = await CatalogRepository.findActiveSkillByName(skill.name);
        if (!catalogSkill) {
          skipped.push(`Kỹ năng "${skill.name}": không có trong danh mục.`);
          continue;
        }
        const existing = await StudentSkillRepository.findByStudentAndSkill(userId, catalogSkill.id);
        if (existing) {
          skipped.push(`Kỹ năng "${skill.name}": đã có trong hồ sơ.`);
          continue;
        }
        await StudentSkillRepository.create(
          {
            studentId: userId,
            skillId: catalogSkill.id,
            proficiency: 'INTERMEDIATE',
            yearsExperience: 0,
          },
          transaction,
        );
        applied.skill += 1;
      }

      // --- Kinh nghiệm: cần tên công ty, vị trí và ngày bắt đầu ---
      for (const experience of confirmedData.experiences) {
        const label = `${experience.position || '?'} @ ${experience.companyName || '?'}`;
        if (!experience.companyName || !experience.position || !experience.startDate) {
          skipped.push(`Kinh nghiệm "${label}": thiếu công ty, vị trí hoặc ngày bắt đầu.`);
          continue;
        }
        await StudentExperienceRepository.create(
          {
            studentId: userId,
            companyName: experience.companyName,
            position: experience.position,
            employmentType: 'INTERNSHIP',
            description: experience.description,
            startDate: experience.startDate,
            endDate: experience.isCurrent ? null : experience.endDate,
            isCurrent: experience.isCurrent,
          },
          transaction,
        );
        applied.experience += 1;
      }

      // --- Dự án: chỉ cần tên dự án ---
      for (const project of confirmedData.projects) {
        if (!project.name) {
          skipped.push('Dự án không có tên.');
          continue;
        }
        await StudentProjectRepository.create(
          {
            studentId: userId,
            name: project.name,
            description: project.description,
            role: project.role,
            githubUrl: null,
            demoUrl: null,
            imageUrl: null,
            startDate: null,
            endDate: null,
            isFeatured: false,
          },
          transaction,
        );
        applied.project += 1;
      }

      // Cập nhật nội dung CV theo dữ liệu người dùng đã xác nhận (UC06.3).
      await ResumeRepository.update(
        resumeId,
        { contentJson: toResumeContentFromExtracted(confirmedData) },
        transaction,
      );

      await ResumeAnalysisRepository.update(
        analysis.id,
        {
          status: 'CONFIRMED',
          confirmedData,
          confirmedAt: new Date(),
        },
        transaction,
      );
    });

    const updated = await ResumeAnalysisRepository.findById(analysis.id);
    return {
      analysis: toResumeAnalysisDto(updated ?? analysis),
      applied,
      skipped,
    };
  }

  /** Tạo bản phân tích mới và chạy trích xuất + phân tích Heuristic. */
  private static async runAnalysis(
    resumeId: number,
    buffer: Buffer,
    extension: ResumeFileExtension,
  ): Promise<ResumeAnalysis> {
    const analysis = await ResumeAnalysisRepository.create({
      resumeId,
      parserVersion: RESUME_PARSER_VERSION,
    });

    await ResumeAnalysisRepository.update(analysis.id, {
      status: 'PROCESSING',
      startedAt: new Date(),
    });

    try {
      const text = await extractResumeText(buffer, extension);
      if (!text) {
        await ResumeAnalysisRepository.update(analysis.id, {
          status: 'FAILED',
          errorMessage:
            'Không trích xuất được văn bản từ CV (có thể là bản scan/ảnh). Vui lòng tải lên tệp PDF/DOCX có lớp văn bản.',
          completedAt: new Date(),
        });
        return (await ResumeAnalysisRepository.findById(analysis.id)) ?? analysis;
      }

      const { data, confidence } = parseResumeText(text);
      await ResumeAnalysisRepository.update(analysis.id, {
        status: 'COMPLETED',
        extractedText: text,
        extractedData: data,
        confidenceData: confidence,
        completedAt: new Date(),
      });
      // UC06 bước 7 — chuẩn hóa dữ liệu trích xuất thành nội dung CV để CV tải lên
      // hiển thị được xem trước và xuất PDF ngay (không phải CV "rỗng").
      await ResumeRepository.update(resumeId, { contentJson: toResumeContentFromExtracted(data) });
      return (await ResumeAnalysisRepository.findById(analysis.id)) ?? analysis;
    } catch (error) {
      await ResumeAnalysisRepository.update(analysis.id, {
        status: 'FAILED',
        errorMessage:
          error instanceof Error ? error.message : 'Lỗi trích xuất CV không xác định.',
        completedAt: new Date(),
      });
      return (await ResumeAnalysisRepository.findById(analysis.id)) ?? analysis;
    }
  }

  private static async findOwned(userId: number, id: number): Promise<Resume> {
    const resume = await ResumeRepository.findById(id);
    if (!resume || resume.studentId !== userId) {
      throw new ApiError(404, 'Không tìm thấy CV.');
    }
    return resume;
  }

  /** Đường dẫn tuyệt đối của tệp trong `public` từ URL `/uploads/...`. */
  private static publicPath(url: string): string {
    return path.join(process.cwd(), 'public', url);
  }
}
