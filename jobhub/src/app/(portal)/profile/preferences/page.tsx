import { redirect } from 'next/navigation';
import { WorkPreferencesSection } from '@/components/profile/WorkPreferencesSection';
import { getServerAuthContext } from '@/middleware';
import { WorkPreferenceService } from '@/services';

/** Trang hình thức làm việc mong muốn (T05.4). */
export default async function WorkPreferencesPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const items = await WorkPreferenceService.list(auth.user.id);

  return <WorkPreferencesSection initial={items} />;
}
