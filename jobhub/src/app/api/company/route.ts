import { CompanyController } from '@/controllers';

/** Hồ sơ doanh nghiệp (T07.1): GET xem, PUT tạo/cập nhật (JSON hoặc multipart kèm logo). */
export async function GET(request: Request) {
  return CompanyController.get(request);
}

export async function PUT(request: Request) {
  return CompanyController.save(request);
}
