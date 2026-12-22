import { MatchingController } from '@/controllers';

/**
 * Gợi ý sinh viên phù hợp cho nhà tuyển dụng (T13 — UC12):
 * - GET: danh sách ứng viên gợi ý cho một tin (`jobId`) xếp theo điểm Matching giảm dần;
 *   chỉ chủ tin xem được (BR03), chỉ tin đang hoạt động và hồ sơ trong phạm vi cho phép (BR09).
 */
export async function GET(request: Request) {
  return MatchingController.listCandidateSuggestions(request);
}
