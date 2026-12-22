import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Users } from 'lucide-react';
import { Card, EmptyState } from '@/components/ui';
import { MatchingCandidateSuggestionsSection } from '@/components/matching/MatchingCandidateSuggestionsSection';
import { ApiError } from '@/lib/http';
import { validateMatchingSuggestionQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { JobService, MatchingService } from '@/services';
import type { JobDto } from '@/types/job';

/** Trang gợi ý ứng viên phù hợp cho một tin tuyển dụng (T13.1 / UC12). */
export default async function JobMatchingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const { id } = await params;
  const jobId = Number.parseInt(id, 10);
  if (!Number.isInteger(jobId) || jobId <= 0) notFound();

  // BR03: chỉ chủ tin xem được gợi ý; 404 khi tin không tồn tại hoặc không thuộc quyền sở hữu.
  let job: JobDto;
  try {
    job = await JobService.getManaged(auth.user.id, jobId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const raw = await searchParams;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((entry) => search.append(key, entry));
    else if (typeof value === 'string') search.append(key, value);
  }
  const query = validateMatchingSuggestionQuery(search);

  // Chỉ tin đang hoạt động mới có gợi ý ứng viên (BR04).
  if (job.status !== 'PUBLISHED' || job.isExpired) {
    return (
      <Card padding="none">
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title="Tin tuyển dụng không hoạt động"
          description="Chỉ có thể xem gợi ý ứng viên cho tin đã đăng và còn hạn ứng tuyển."
          action={
            <Link
              href="/company/matching"
              className="inline-flex h-10 select-none items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary-600 px-4 text-body font-semibold text-text-inverse transition-colors duration-[175ms] ease-out hover:bg-primary-800 active:bg-primary-900"
            >
              Chọn tin khác
            </Link>
          }
        />
      </Card>
    );
  }

  const initial = await MatchingService.listSuggestedCandidates(auth.user.id, { ...query, jobId });

  return (
    <MatchingCandidateSuggestionsSection
      jobId={jobId}
      jobTitle={job.title}
      initial={initial}
      initialFilters={query}
    />
  );
}
