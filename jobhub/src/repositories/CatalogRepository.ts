import { Op, type Model, type ModelStatic, type WhereOptions } from 'sequelize';
import {
  Company,
  Industry,
  Job,
  JobMajor,
  JobSkill,
  Major,
  ProjectSkill,
  Skill,
  StudentEducation,
  StudentSkill,
  University,
} from '@/models';
import type { CatalogType, AdminCatalogListQuery } from '@/types/catalog';
import type { SkillCategory } from '@/types/enums';

/**
 * Repository cho các bảng danh mục dùng khi chọn dữ liệu hồ sơ (T04.2, T05.1):
 * `universities`, `majors`, `skills`, `industries`.
 *
 * T18.2 bổ sung nhóm thao tác CRUD (đọc toàn bộ kể cả ngừng dùng, thêm, sửa, xóa)
 * và đếm số bản ghi đang tham chiếu để chặn xóa cứng.
 */

/** Bốn model danh mục, tra theo tham số route `[type]`. */
const MODELS: Record<CatalogType, ModelStatic<Model>> = {
  universities: University as unknown as ModelStatic<Model>,
  majors: Major as unknown as ModelStatic<Model>,
  skills: Skill as unknown as ModelStatic<Model>,
  industries: Industry as unknown as ModelStatic<Model>,
};

/** Bản ghi danh mục đã chuẩn hóa về một hình dạng chung cho tầng Service/DTO. */
export interface CatalogRow {
  id: number;
  name: string;
  code: string | null;
  category: SkillCategory | null;
  description: string | null;
  address: string | null;
  province: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface CatalogCreateInput {
  name: string;
  code?: string | null;
  category?: SkillCategory | null;
  description?: string | null;
  address?: string | null;
  province?: string | null;
  isActive?: boolean;
}

function toCatalogRow(instance: Model): CatalogRow {
  const raw = instance.get({ plain: true }) as Record<string, unknown>;
  return {
    id: raw.id as number,
    name: (raw.name as string) ?? '',
    code: (raw.code as string | null) ?? null,
    category: (raw.category as SkillCategory | null) ?? null,
    description: (raw.description as string | null) ?? null,
    address: (raw.address as string | null) ?? null,
    province: (raw.province as string | null) ?? null,
    isActive: Boolean(raw.isActive),
    createdAt: raw.createdAt as Date,
  };
}

export class CatalogRepository {
  static listUniversities(): Promise<University[]> {
    return University.findAll({
      where: { isActive: true },
      attributes: ['id', 'name', 'code'],
      order: [['name', 'ASC']],
    });
  }

  static listMajors(): Promise<Major[]> {
    return Major.findAll({
      where: { isActive: true },
      attributes: ['id', 'name', 'code'],
      order: [['name', 'ASC']],
    });
  }

  static listSkills(category?: SkillCategory): Promise<Skill[]> {
    return Skill.findAll({
      where: { isActive: true, ...(category ? { category } : {}) },
      attributes: ['id', 'name', 'category'],
      order: [
        ['category', 'ASC'],
        ['name', 'ASC'],
      ],
    });
  }

  /** Lấy các kỹ năng đang hoạt động theo danh sách id (dùng khi gán cho dự án). */
  static listActiveByIds(ids: number[]): Promise<Skill[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return Skill.findAll({
      where: { id: ids, isActive: true },
      attributes: ['id'],
    });
  }

  /** Lấy các ngành học đang hoạt động theo danh sách id (T08.1 — gán `job_majors`). */
  static listActiveMajorsByIds(ids: number[]): Promise<Major[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return Major.findAll({
      where: { id: ids, isActive: true },
      attributes: ['id'],
    });
  }

  /** T07.1 — danh mục lĩnh vực hoạt động của doanh nghiệp. */
  static listIndustries(): Promise<Industry[]> {
    return Industry.findAll({
      where: { isActive: true },
      attributes: ['id', 'name'],
      order: [['name', 'ASC']],
    });
  }

  static findActiveIndustryById(id: number): Promise<Industry | null> {
    return Industry.findOne({ where: { id, isActive: true }, attributes: ['id'] });
  }

  static findActiveUniversityById(id: number): Promise<University | null> {
    return University.findOne({ where: { id, isActive: true }, attributes: ['id'] });
  }

  static findActiveMajorById(id: number): Promise<Major | null> {
    return Major.findOne({ where: { id, isActive: true }, attributes: ['id'] });
  }

  static findActiveSkillById(id: number): Promise<Skill | null> {
    return Skill.findOne({ where: { id, isActive: true }, attributes: ['id'] });
  }

  /**
   * T06.3 — tra cứu danh mục theo tên để ánh xạ dữ liệu trích xuất từ CV sang hồ sơ.
   * So khớp không phân biệt hoa/thường nhờ collation mặc định của MySQL.
   */
  static findActiveUniversityByName(name: string): Promise<University | null> {
    return University.findOne({ where: { name, isActive: true }, attributes: ['id', 'name'] });
  }

  static findActiveMajorByName(name: string): Promise<Major | null> {
    return Major.findOne({ where: { name, isActive: true }, attributes: ['id', 'name'] });
  }

  static findActiveSkillByName(name: string): Promise<Skill | null> {
    return Skill.findOne({ where: { name, isActive: true }, attributes: ['id', 'name'] });
  }

  /* ---------------------------------------------------------------------- */
  /* T18.2 — Quản lý danh mục dữ liệu (UC23)                                 */
  /* ---------------------------------------------------------------------- */

  /** Danh sách danh mục cho admin: bao gồm cả mục đã ngừng dùng, lọc & phân trang. */
  static async listAll(
    type: CatalogType,
    query: AdminCatalogListQuery,
  ): Promise<{ rows: CatalogRow[]; count: number }> {
    const where: WhereOptions = {};
    if (query.keyword) where.name = { [Op.like]: `%${query.keyword}%` };
    if (query.isActive !== undefined) where.isActive = query.isActive;

    const { rows, count } = await MODELS[type].findAndCountAll({
      where,
      order: [
        ['name', 'ASC'],
        ['id', 'ASC'],
      ],
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    });

    return { rows: rows.map(toCatalogRow), count };
  }

  /** Tìm một mục danh mục theo id (bất kể trạng thái hoạt động). */
  static async findById(type: CatalogType, id: number): Promise<CatalogRow | null> {
    const instance = await MODELS[type].findByPk(id);
    return instance ? toCatalogRow(instance) : null;
  }

  /** Tìm theo tên (không phân biệt hoa/thường) để kiểm tra trùng lặp. */
  static async findByName(type: CatalogType, name: string): Promise<CatalogRow | null> {
    const instance = await MODELS[type].findOne({ where: { name } });
    return instance ? toCatalogRow(instance) : null;
  }

  /** Tìm theo mã (chỉ `universities`/`majors` có cột `code`) để kiểm tra trùng lặp. */
  static async findByCode(type: CatalogType, code: string): Promise<CatalogRow | null> {
    if (type !== 'universities' && type !== 'majors') return null;
    const instance = await MODELS[type].findOne({ where: { code } });
    return instance ? toCatalogRow(instance) : null;
  }

  static async create(type: CatalogType, input: CatalogCreateInput): Promise<CatalogRow> {
    const created = await MODELS[type].create({
      name: input.name,
      code: input.code ?? null,
      category: input.category ?? null,
      description: input.description ?? null,
      address: input.address ?? null,
      province: input.province ?? null,
      isActive: input.isActive ?? true,
    } as never);
    return toCatalogRow(created);
  }

  static async update(
    type: CatalogType,
    id: number,
    input: CatalogCreateInput,
  ): Promise<void> {
    await MODELS[type].update(
      {
        name: input.name,
        code: input.code ?? null,
        category: input.category ?? null,
        description: input.description ?? null,
        address: input.address ?? null,
        province: input.province ?? null,
        isActive: input.isActive ?? true,
      } as never,
      { where: { id } },
    );
  }

  static async destroy(type: CatalogType, id: number): Promise<void> {
    await MODELS[type].destroy({ where: { id } });
  }

  /** Đếm số bản ghi đang tham chiếu tới một mục danh mục (để chặn xóa cứng). */
  static async countReferences(type: CatalogType, id: number): Promise<number> {
    switch (type) {
      case 'universities':
        return StudentEducation.count({ where: { universityId: id } });
      case 'majors': {
        const [educations, jobs] = await Promise.all([
          StudentEducation.count({ where: { majorId: id } }),
          JobMajor.count({ where: { majorId: id } }),
        ]);
        return educations + jobs;
      }
      case 'skills': {
        const [studentSkills, jobSkills, projectSkills] = await Promise.all([
          StudentSkill.count({ where: { skillId: id } }),
          JobSkill.count({ where: { skillId: id } }),
          ProjectSkill.count({ where: { skillId: id } }),
        ]);
        return studentSkills + jobSkills + projectSkills;
      }
      default: {
        const [companies, jobs] = await Promise.all([
          Company.count({ where: { industryId: id } }),
          Job.count({ where: { industryId: id } }),
        ]);
        return companies + jobs;
      }
    }
  }
}
