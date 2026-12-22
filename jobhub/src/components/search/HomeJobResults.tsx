'use client';

import Link from 'next/link';
import { ChevronRight, SearchX } from 'lucide-react';
import { Card, EmptyState, Skeleton } from '@/components/ui';
import { JobCard } from '@/components/job/JobCard';
import { useSearch } from './SearchProvider';
import type { JobListItemDto } from '@/types/job';

/**
 * Khu vực danh sách việc làm trên trang chủ (T09).
 *
 * Khi người dùng gõ ở thanh tìm kiếm trên Header, kết quả gợi ý hiển thị ngay tại
 * trang chủ; khi chưa tìm kiếm, hiển thị danh sách việc làm nổi bật ban đầu.
 */
export function HomeJobResults({ initial }: { initial: JobListItemDto[] }) {
  const { keyword, suggestions, isSuggesting, mode } = useSearch();
  const trimmed = keyword.trim();
  // Nhà tuyển dụng tìm ứng viên (panel ở Header) nên khu vực việc làm giữ nguyên danh sách nổi bật.
  const isSearching = mode === 'job' && trimmed.length > 0;
  const jobs = isSearching ? suggestions : initial;

  return (
    <section className="app-container py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-h2 font-bold text-text-primary">
            {isSearching ? `Kết quả gợi ý cho “${trimmed}”` : 'Việc làm nổi bật'}
          </h2>
          <p className="text-body text-text-secondary">
            {isSearching
              ? 'Các tin tuyển dụng khớp với từ khóa bạn đang tìm.'
              : 'Cơ hội mới nhất từ các doanh nghiệp đang tuyển dụng.'}
          </p>
        </div>
        <Link
          href={isSearching ? `/jobs?keyword=${encodeURIComponent(trimmed)}` : '/jobs'}
          className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-700 transition-colors duration-150 ease-out hover:text-primary-800"
        >
          {isSearching ? 'Xem tất cả kết quả' : 'Xem tất cả'}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {isSearching && isSuggesting && jobs.length === 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="flex flex-col gap-4">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
            title={isSearching ? 'Không tìm thấy việc làm phù hợp' : 'Chưa có tin tuyển dụng nào'}
            description={
              isSearching
                ? 'Hãy thử từ khóa khác hoặc xem toàn bộ danh sách việc làm đang mở.'
                : 'Hiện chưa có tin tuyển dụng đang mở. Vui lòng quay lại sau để khám phá cơ hội mới.'
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job, index) => (
            <JobCard key={job.id} job={job} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}
