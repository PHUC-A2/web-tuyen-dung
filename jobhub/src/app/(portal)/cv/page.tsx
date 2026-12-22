import { redirect } from 'next/navigation';
import { ResumeListSection } from '@/components/cv/ResumeListSection';
import { getServerAuthContext } from '@/middleware';
import { ResumeService } from '@/services';

/** Danh sách CV của sinh viên (T06.1/T06.2). */
export default async function ResumesPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const items = await ResumeService.list(auth.user.id);
  return <ResumeListSection initial={items} />;
}
