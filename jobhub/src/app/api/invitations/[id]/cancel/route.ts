import { InvitationController } from '@/controllers';

/**
 * Thu hồi lời mời ứng tuyển (T15.2 — UC17):
 * - POST: nhà tuyển dụng thu hồi lời mời đang chờ phản hồi.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return InvitationController.cancel(request, id);
}
