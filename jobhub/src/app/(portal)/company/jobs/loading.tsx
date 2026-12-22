import { Card, Skeleton, SkeletonText } from '@/components/ui';

/** Trạng thái tải danh sách tin tuyển dụng (T08.3). */
export default function CompanyJobsLoading() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <Card>
        <SkeletonText lines={6} />
      </Card>
    </div>
  );
}
