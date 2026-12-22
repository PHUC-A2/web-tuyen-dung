import { Card, Skeleton, SkeletonText } from '@/components/ui';

/** Trạng thái tải hồ sơ doanh nghiệp (T07) — giữ bố cục để tránh nhảy trang. */
export default function CompanyLoading() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-6 w-48" />
          <SkeletonText lines={3} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </Card>
    </div>
  );
}
