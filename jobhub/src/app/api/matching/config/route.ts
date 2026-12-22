import { MatchingController } from '@/controllers';

/**
 * Cấu hình Matching đang áp dụng (T11.1):
 * - GET: trả trọng số 6 tiêu chí và ngưỡng phân loại mức phù hợp (yêu cầu đăng nhập).
 */
export async function GET(request: Request) {
  return MatchingController.getConfig(request);
}
