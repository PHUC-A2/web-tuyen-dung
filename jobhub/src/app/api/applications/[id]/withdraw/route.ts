import { ApplicationController } from '@/controllers';

/**
 * Rút đơn ứng tuyển (T14.2 — UC14):
 * - POST: sinh viên rút đơn của mình (chuyển sang WITHDRAWN) khi đơn chưa kết thúc.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return ApplicationController.withdraw(request, id);
}
