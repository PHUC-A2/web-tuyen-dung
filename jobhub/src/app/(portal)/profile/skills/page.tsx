import { redirect } from 'next/navigation';
import { SkillsSection } from '@/components/profile/SkillsSection';
import { getServerAuthContext } from '@/middleware';
import { CatalogService, StudentSkillService } from '@/services';

/** Trang kỹ năng của sinh viên (T05.1). */
export default async function SkillsPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const [items, skills] = await Promise.all([
    StudentSkillService.list(auth.user.id),
    CatalogService.listSkills(),
  ]);

  return <SkillsSection initial={items} skills={skills} />;
}
