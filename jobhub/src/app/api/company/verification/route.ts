import { CompanyController } from '@/controllers';

/** Gửi yêu cầu xác minh doanh nghiệp (T07.2): POST không cần body. */
export async function POST(request: Request) {
  return CompanyController.submitVerification(request);
}
