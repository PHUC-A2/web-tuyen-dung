import { redirect } from 'next/navigation';
import { ExperiencesSection } from '@/components/profile/ExperiencesSection';
import { getServerAuthContext } from '@/middleware';
import { ExperienceService } from '@/services';

/** Trang kinh nghiệm làm việc (T05.2). */
export default async function ExperiencesPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const items = await ExperienceService.list(auth.user.id);
  return <ExperiencesSection initial={items} />;
}
