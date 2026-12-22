import { Card, Skeleton, SkeletonText } from '@/components/ui';

/** Trạng thái tải danh sách CV (T06) — giữ bố cục lưới để tránh nhảy trang. */
export default function ResumesLoading() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <Card key={index}>
          <div className="flex flex-col gap-4">
            <Skeleton className="h-5 w-40" />
            <SkeletonText lines={2} />
            <Skeleton className="h-9 w-full" />
          </div>
        </Card>
      ))}
    </div>
  );
}
