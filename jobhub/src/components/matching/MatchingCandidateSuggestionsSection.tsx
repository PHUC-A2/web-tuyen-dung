'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Users } from 'lucide-react';
import { Card, EmptyState, Pagination, Select, Skeleton, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { MatchingCandidateCard } from './MatchingCandidateCard';
import { MATCHING_LEVEL_OPTIONS } from './matchingLabels';
import type { MatchingCandidateSuggestionListDto, MatchingSuggestionQuery } from '@/types/matching';

const LEVEL_ALL = 'ALL';

/**
 * Khối danh sách ứng viên gợi ý cho một tin tuyển dụng (T13.1 / UC12):
 * xếp hạng theo điểm Matching, lọc theo mức phù hợp và phân trang qua API
 * `/api/matching/candidates?jobId=`.
 */
export function MatchingCandidateSuggestionsSection({
  jobId,
  jobTitle,
  initial,
  initialFilters,
}: {
  jobId: number;
  jobTitle: string;
  initial: MatchingCandidateSuggestionListDto;
  initialFilters: MatchingSuggestionQuery;
}) {
  const toast = useToast();
  const [level, setLevel] = useState<string>(initialFilters.level ?? LEVEL_ALL);
  const [result, setResult] = useState<MatchingCandidateSuggestionListDto>(initial);
  const [isLoading, setIsLoading] = useState(false);

  async function fetchSuggestions(nextLevel: string, page: number) {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('jobId', String(jobId));
      if (nextLevel !== LEVEL_ALL) params.set('level', nextLevel);
      params.set('page', String(page));
      const data = await apiRequest<MatchingCandidateSuggestionListDto>(
        `/api/matching/candidates?${params.toString()}`,
      );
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
      <Link
        href="/company/matching"
        className="inline-flex w-fit items-center gap-1.5 text-body-sm font-medium text-text-secondary transition-colors duration-150 ease-out hover:text-primary-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại chọn tin tuyển dụng
      </Link>

      <div className="flex flex-col gap-1">
        <h1 className="inline-flex items-center gap-2 text-h2 font-bold text-text-primary">
          <Users className="h-6 w-6 text-primary-600" aria-hidden="true" />
          Ứng viên phù hợp
        </h1>
        <p className="text-body text-text-secondary">
          Sinh viên được xếp hạng theo mức độ phù hợp với tin “{jobTitle}”.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-text-secondary">
          {isLoading ? 'Đang tải danh sách...' : `Tìm thấy ${result.total} ứng viên phù hợp`}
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
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : result.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có ứng viên phù hợp"
            description="Chưa có sinh viên phù hợp với tin tuyển dụng này. Hãy thử đổi mức phù hợp hoặc điều chỉnh yêu cầu tin tuyển dụng."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {result.items.map((suggestion, index) => (
            <MatchingCandidateCard
              key={suggestion.candidate.userId}
              suggestion={suggestion}
              index={index}
            />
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
