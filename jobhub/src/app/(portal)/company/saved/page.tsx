import { redirect } from 'next/navigation';
import { SavedCandidateListSection } from '@/components/saved/SavedCandidateListSection';
import { validateSavedCandidateListQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { SavedCandidateService } from '@/services';

/** Trang danh sách hồ sơ ứng viên tiềm năng đã lưu (T15.1 / UC16). */
export default async function CompanySavedCandidatesPage({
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

  const query = validateSavedCandidateListQuery(params);
  const result = await SavedCandidateService.list(auth.user.id, query);

  return <SavedCandidateListSection initial={result} keyword={query.keyword ?? ''} />;
}
