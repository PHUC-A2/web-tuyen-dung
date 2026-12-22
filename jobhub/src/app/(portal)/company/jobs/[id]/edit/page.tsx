import { notFound, redirect } from 'next/navigation';
import { JobFormSection } from '@/components/job/JobFormSection';
import { ApiError } from '@/lib/http';
import { getServerAuthContext } from '@/middleware';
import { CatalogService, JobService } from '@/services';

/** Chỉnh sửa tin tuyển dụng (T08.1 / UC08) — chỉ áp dụng cho tin bản nháp hoặc bị từ chối. */
export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const { id } = await params;
  const jobId = Number.parseInt(id, 10);
  if (!Number.isInteger(jobId) || jobId <= 0) notFound();

  const [job, industries, skills, majors] = await Promise.all([
    JobService.getManaged(auth.user.id, jobId).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
    CatalogService.listIndustries(),
    CatalogService.listSkills(),
    CatalogService.listMajors(),
  ]);

  if (!job) notFound();

  return <JobFormSection initial={job} industries={industries} skills={skills} majors={majors} />;
}
