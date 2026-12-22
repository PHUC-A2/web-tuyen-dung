import { AdminMatchingConfigSection } from '@/components/admin/AdminMatchingConfigSection';
import { ApiError } from '@/lib/http';
import { MatchingService } from '@/services';
import type { MatchingConfigDto } from '@/types/matching';

/**
 * Cấu hình mặc định theo tài liệu, dùng khi hệ thống chưa có cấu hình đang áp dụng
 * để admin tạo phiên bản đầu tiên.
 */
const FALLBACK_CONFIG: MatchingConfigDto = {
  id: 0,
  version: 0,
  weights: { skill: 35, major: 25, level: 15, workMode: 10, location: 10, portfolio: 5 },
  thresholds: { veryHigh: 85, good: 70, fair: 50 },
  isActive: true,
  createdAt: null,
};

/** Trang cấu hình Matching (T19.1 / UC24). */
export default async function AdminMatchingPage() {
  let config: MatchingConfigDto;
  try {
    config = await MatchingService.getConfig();
  } catch (error) {
    if (error instanceof ApiError && error.status === 500) config = FALLBACK_CONFIG;
    else throw error;
  }

  return <AdminMatchingConfigSection config={config} />;
}
