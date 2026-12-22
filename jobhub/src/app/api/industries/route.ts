import { CatalogController } from '@/controllers';

/** Danh mục lĩnh vực hoạt động (T07.1, T09.1): công khai cho biểu mẫu & bộ lọc việc làm. */
export async function GET() {
  return CatalogController.listIndustries();
}
