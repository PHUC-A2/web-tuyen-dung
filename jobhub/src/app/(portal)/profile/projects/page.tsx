import { redirect } from 'next/navigation';
import { ProjectsSection } from '@/components/profile/ProjectsSection';
import { getServerAuthContext } from '@/middleware';
import { CatalogService, ProjectService } from '@/services';

/** Trang dự án & Portfolio (T05.3). */
export default async function ProjectsPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const [items, skills] = await Promise.all([
    ProjectService.list(auth.user.id),
    CatalogService.listSkills(),
  ]);

  return <ProjectsSection initial={items} skills={skills} />;
}
