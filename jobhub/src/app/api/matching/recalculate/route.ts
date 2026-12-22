import { MatchingController } from '@/controllers';

/**
 * Tính lại điểm Matching (T11.2 — BR07/BR14):
 * - POST: tính lại theo phạm vi (`scope=PAIR|STUDENT|JOB|ALL`), chỉ ADMIN thực hiện.
 *   Lưu vào `matching_results` (UNIQUE student_id + job_id + config_id) kèm `explanation` (BR08).
 */
export async function POST(request: Request) {
  return MatchingController.recalculate(request);
}
