import { SavedCandidateController } from '@/controllers';

/**
 * Hồ sơ sinh viên tiềm năng (T15.1 — UC16):
 * - GET: danh sách hồ sơ đã lưu (lọc theo tên, phân trang).
 * - POST: lưu hồ sơ sinh viên (chống trùng — UNIQUE employer_user_id+student_id).
 * - DELETE: bỏ lưu hồ sơ (`?studentId=`).
 */
export async function GET(request: Request) {
  return SavedCandidateController.list(request);
}

export async function POST(request: Request) {
  return SavedCandidateController.create(request);
}

export async function DELETE(request: Request) {
  return SavedCandidateController.remove(request);
}
