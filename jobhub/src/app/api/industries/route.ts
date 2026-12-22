import { CatalogController } from '@/controllers';

/** Danh mục lĩnh vực hoạt động (T07.1): GET dùng cho biểu mẫu hồ sơ doanh nghiệp. */
export async function GET(request: Request) {
  return CatalogController.listIndustries(request);
}
