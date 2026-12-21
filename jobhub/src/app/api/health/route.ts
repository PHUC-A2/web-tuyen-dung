import { NextResponse } from 'next/server';
import { checkDatabaseConnection } from '@/lib/database';

/**
 * GET /api/health
 * Kiểm tra trạng thái dịch vụ và kết nối CSDL "jobhub".
 */
export async function GET() {
  const database = await checkDatabaseConnection();
  const healthy = database.status === 'connected';

  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      service: 'jobhub-api',
      timestamp: new Date().toISOString(),
      dependencies: {
        database,
      },
    },
    { status: healthy ? 200 : 503 },
  );
}
