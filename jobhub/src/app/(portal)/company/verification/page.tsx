import { redirect } from 'next/navigation';
import { CompanyVerificationSection } from '@/components/company/CompanyVerificationSection';
import { getServerAuthContext } from '@/middleware';
import { CompanyService } from '@/services';

/** Gửi & theo dõi trạng thái xác minh doanh nghiệp (T07.2). */
export default async function CompanyVerificationPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const company = await CompanyService.getDetail(auth.user.id);
  return <CompanyVerificationSection initial={company} />;
}
