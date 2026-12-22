import { InvitationController } from '@/controllers';

/**
 * Phản hồi lời mời ứng tuyển (T15.3 — UC18):
 * - POST: sinh viên chấp nhận/từ chối lời mời (BR11 — không đồng nghĩa được tuyển).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return InvitationController.respond(request, id);
}
