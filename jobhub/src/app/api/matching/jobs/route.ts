import { MatchingController } from '@/controllers';

/**
 * Gợi ý việc làm phù hợp cho sinh viên (T12 — UC11):
 * - GET: danh sách việc làm gợi ý xếp theo điểm Matching giảm dần, chỉ gồm tin PUBLISHED
 *   còn hạn (BR04); hỗ trợ phân trang và lọc theo mức phù hợp.
 */
export async function GET(request: Request) {
  return MatchingController.listJobSuggestions(request);
}
