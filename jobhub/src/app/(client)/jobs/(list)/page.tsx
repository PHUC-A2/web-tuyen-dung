import type { Metadata } from 'next';
import { JobSearchSection } from '@/components/job/JobSearchSection';
import { validateJobListQuery } from '@/lib/validation';
import { CatalogService, JobService } from '@/services';

export const metadata: Metadata = {
  title: 'Tìm việc làm | JobHub',
  description: 'Tìm kiếm việc làm, thực tập phù hợp với kỹ năng, ngành học và mong muốn của bạn.',
};

/** Trang danh sách & bộ lọc việc làm (T09.1 / UC09). */
export default async function JobsPage({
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

  const query = validateJobListQuery(params);

  const [result, industries, skills] = await Promise.all([
    JobService.listPublic(query),
    CatalogService.listIndustries(),
    CatalogService.listSkills(),
  ]);

  return (
    <div className="app-container py-10">
      <JobSearchSection initial={result} initialFilters={query} industries={industries} skills={skills} />
    </div>
  );
}
