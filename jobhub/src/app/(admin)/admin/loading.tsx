import { Card, Skeleton, SkeletonText } from '@/components/ui';

/** Trạng thái tải chung cho khu vực quản trị (T20.3). */
export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} padding="md">
            <SkeletonText lines={2} />
          </Card>
        ))}
      </div>
      <Card padding="lg">
        <SkeletonText lines={6} />
      </Card>
    </div>
  );
}
