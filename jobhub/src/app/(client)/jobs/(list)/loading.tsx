import { Card, Skeleton } from '@/components/ui';

/**
 * Trạng thái tải danh sách việc làm (T09.1).
 * Đặt trong route group `(list)` để Suspense boundary chỉ bao phủ trang danh sách,
 * không bao phủ trang chi tiết `/jobs/[slug]` — nhờ đó `notFound()` ở trang chi tiết
 * chạy trước khi phản hồi bắt đầu stream và trả đúng HTTP 404.
 */
export default function JobsLoading() {
  return (
    <div className="app-container flex flex-col gap-5 py-10">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-11 w-full" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <Skeleton className="hidden h-[420px] w-[300px] shrink-0 lg:block" />
        <div className="grid flex-1 grid-cols-1 gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="flex flex-col gap-4">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
