import { redirect } from 'next/navigation';
import { EducationSection } from '@/components/profile/EducationSection';
import { getServerAuthContext } from '@/middleware';
import { CatalogService, EducationService } from '@/services';

/** Trang quá trình học vấn (T04.2). */
export default async function EducationPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const [items, universities, majors] = await Promise.all([
    EducationService.list(auth.user.id),
    CatalogService.listUniversities(),
    CatalogService.listMajors(),
  ]);

  return <EducationSection initial={items} universities={universities} majors={majors} />;
}
