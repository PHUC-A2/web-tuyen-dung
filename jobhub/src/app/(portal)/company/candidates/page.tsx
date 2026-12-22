import { CandidateSearchSection } from '@/components/candidate/CandidateSearchSection';
import { validateCandidateListQuery } from '@/lib/validation';
import { CandidateService, CatalogService } from '@/services';

/** Trang tìm kiếm & lọc ứng viên cho nhà tuyển dụng (T10.1 / UC10). */
export default async function CompanyCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((entry) => params.append(key, entry));
    else if (typeof value === 'string') params.append(key, value);
  }

  const query = validateCandidateListQuery(params);

  const [result, universities, majors, skills] = await Promise.all([
    CandidateService.list(query),
    CatalogService.listUniversities(),
    CatalogService.listMajors(),
    CatalogService.listSkills(),
  ]);

  return (
    <CandidateSearchSection
      initial={result}
      initialFilters={query}
      universities={universities}
      majors={majors}
      skills={skills}
    />
  );
}
