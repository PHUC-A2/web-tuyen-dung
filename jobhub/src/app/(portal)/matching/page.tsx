import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MatchingJobSuggestionsSection } from '@/components/matching/MatchingJobSuggestionsSection';
import { validateMatchingSuggestionQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { MatchingService } from '@/services';

export const metadata: Metadata = {
  title: 'Việc làm phù hợp | JobHub',
  description: 'Danh sách việc làm được gợi ý theo mức độ phù hợp với hồ sơ và kỹ năng của bạn.',
};

/** Trang việc làm gợi ý cho sinh viên (T12.1 / UC11). */
export default async function MatchingJobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((entry) => params.append(key, entry));
    else if (typeof value === 'string') params.append(key, value);
  }

  const query = validateMatchingSuggestionQuery(params);
  const initial = await MatchingService.listSuggestedJobs(auth.user.id, query);

  return <MatchingJobSuggestionsSection initial={initial} initialFilters={query} />;
}
