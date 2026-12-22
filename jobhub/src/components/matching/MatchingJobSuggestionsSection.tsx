'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Card, EmptyState, Pagination, Select, Skeleton, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { MatchingJobCard } from './MatchingJobCard';
import { MATCHING_LEVEL_OPTIONS } from './matchingLabels';
import type { MatchingJobSuggestionListDto, MatchingSuggestionQuery } from '@/types/matching';

const LEVEL_ALL = 'ALL';

/**
 * Khối danh sách việc làm gợi ý cho sinh viên (T12.1 / UC11):
 * xếp hạng theo điểm Matching, lọc theo mức phù hợp và phân trang qua API `/api/matching/jobs`.
 */
export function MatchingJobSuggestionsSection({
  initial,
  initialFilters,
}: {
  initial: MatchingJobSuggestionListDto;
  initialFilters: MatchingSuggestionQuery;
}) {
  const toast = useToast();
  const [level, setLevel] = useState<string>(initialFilters.level ?? LEVEL_ALL);
  const [result, setResult] = useState<MatchingJobSuggestionListDto>(initial);
  const [isLoading, setIsLoading] = useState(false);

  async function fetchSuggestions(nextLevel: string, page: number) {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (nextLevel !== LEVEL_ALL) params.set('level', nextLevel);
      params.set('page', String(page));
      const data = await apiRequest<MatchingJobSuggestionListDto>(`/api/matching/jobs?${params.toString()}`);
      setResult(data);
    } catch (error) {
      toast.error(
        'Không tải được danh sách gợi ý',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleLevelChange(value: string) {
    setLevel(value);
    void fetchSuggestions(value, 1);
  }

  const levelOptions = [{ value: LEVEL_ALL, label: 'Tất cả mức phù hợp' }, ...MATCHING_LEVEL_OPTIONS];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="inline-flex items-center gap-2 text-h2 font-bold text-text-primary">
          <Sparkles className="h-6 w-6 text-primary-600" aria-hidden="true" />
          Việc làm phù hợp
        </h1>
        <p className="text-body text-text-secondary">
          Danh sách việc làm được xếp hạng theo mức độ phù hợp với hồ sơ, kỹ năng và mong muốn của bạn.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-text-secondary">
          {isLoading ? 'Đang tải danh sách...' : `Tìm thấy ${result.total} việc làm phù hợp`}
        </p>
        <Select
          aria-label="Lọc theo mức phù hợp"
          options={levelOptions}
          value={level}
          onChange={(event) => handleLevelChange(event.target.value)}
          containerClassName="w-[220px]"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="flex flex-col gap-4">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : result.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có việc làm phù hợp"
            description="Hãy hoàn thiện hồ sơ, bổ sung kỹ năng và mong muốn làm việc để nhận gợi ý chính xác hơn."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {result.items.map((suggestion, index) => (
            <MatchingJobCard key={suggestion.job.id} suggestion={suggestion} index={index} />
          ))}
        </div>
      )}

      <div className="flex items-center justify-center gap-3">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          onChange={(page) => fetchSuggestions(level, page)}
        />
      </div>
    </div>
  );
}
