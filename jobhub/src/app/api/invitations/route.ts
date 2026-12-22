import { InvitationController } from '@/controllers';

/**
 * Lời mời ứng tuyển (T15.2/T15.3 — UC17/UC18):
 * - GET: sinh viên xem lời mời nhận được; `?scope=sent` trả danh sách đã gửi cho nhà tuyển dụng.
 * - POST: nhà tuyển dụng gửi lời mời gắn một tin đang hoạt động (BR10).
 */
export async function GET(request: Request) {
  return InvitationController.list(request);
}

export async function POST(request: Request) {
  return InvitationController.create(request);
}
