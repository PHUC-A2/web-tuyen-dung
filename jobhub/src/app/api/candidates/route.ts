import { CandidateController } from '@/controllers';

/**
 * Tìm kiếm & lọc sinh viên cho nhà tuyển dụng (T10.1 — UC10):
 * - GET: danh sách sinh viên theo bộ lọc (từ khóa, trường, ngành, năm học, kỹ năng,
 *   kinh nghiệm, hình thức). Chỉ trả hồ sơ trong phạm vi cho phép (BR09).
 */
export async function GET(request: Request) {
  return CandidateController.list(request);
}
