import { redirect } from 'next/navigation';
import { JobFormSection } from '@/components/job/JobFormSection';
import { getServerAuthContext } from '@/middleware';
import { CatalogService } from '@/services';

/** Tạo tin tuyển dụng mới (T08.1 / UC08). */
export default async function CreateJobPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const [industries, skills, majors] = await Promise.all([
    CatalogService.listIndustries(),
    CatalogService.listSkills(),
    CatalogService.listMajors(),
  ]);

  return <JobFormSection initial={null} industries={industries} skills={skills} majors={majors} />;
}
