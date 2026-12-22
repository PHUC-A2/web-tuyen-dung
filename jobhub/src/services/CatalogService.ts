import { CatalogRepository } from '@/repositories';
import type { CatalogOptionDto } from '@/types/profile';
import type { SkillCategory } from '@/types/enums';

/**
 * Nghiệp vụ danh mục dùng cho biểu mẫu hồ sơ (T04.2, T05.1):
 * cấp danh sách trường học, ngành học và kỹ năng đang hoạt động.
 */
export class CatalogService {
  static async listUniversities(): Promise<CatalogOptionDto[]> {
    const universities = await CatalogRepository.listUniversities();
    return universities.map((university) => ({
      id: university.id,
      name: university.name,
      code: university.code,
    }));
  }

  static async listMajors(): Promise<CatalogOptionDto[]> {
    const majors = await CatalogRepository.listMajors();
    return majors.map((major) => ({ id: major.id, name: major.name, code: major.code }));
  }

  static async listSkills(category?: SkillCategory): Promise<CatalogOptionDto[]> {
    const skills = await CatalogRepository.listSkills(category);
    return skills.map((skill) => ({ id: skill.id, name: skill.name, category: skill.category }));
  }
}
