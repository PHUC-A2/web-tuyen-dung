import { redirect } from 'next/navigation';
import { ProfileInfoForm } from '@/components/profile/ProfileInfoForm';
import { getServerAuthContext } from '@/middleware';
import { ProfileService } from '@/services';

/** Trang thông tin cá nhân sinh viên (T04.1). */
export default async function ProfilePage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const detail = await ProfileService.getDetail(auth.user.id);
  return <ProfileInfoForm initial={detail} />;
}
