import { CatalogController } from '@/controllers';

/** T09.1 — danh mục kỹ năng (lọc `?category=`) cho bộ lọc việc làm công khai. */
export async function GET(request: Request) {
  return CatalogController.listSkills(request);
}
