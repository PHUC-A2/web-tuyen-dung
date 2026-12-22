import { Major, Skill, University } from '@/models';
import type { SkillCategory } from '@/types/enums';

/**
 * Repository cho các bảng danh mục dùng khi chọn dữ liệu hồ sơ (T04.2, T05.1):
 * `universities`, `majors`, `skills`.
 */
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

  static findActiveUniversityById(id: number): Promise<University | null> {
    return University.findOne({ where: { id, isActive: true }, attributes: ['id'] });
  }

  static findActiveMajorById(id: number): Promise<Major | null> {
    return Major.findOne({ where: { id, isActive: true }, attributes: ['id'] });
  }

  static findActiveSkillById(id: number): Promise<Skill | null> {
    return Skill.findOne({ where: { id, isActive: true }, attributes: ['id'] });
  }
}
