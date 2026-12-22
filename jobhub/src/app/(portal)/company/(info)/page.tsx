import { redirect } from 'next/navigation';
import { CompanyProfileSection } from '@/components/company/CompanyProfileSection';
import { getServerAuthContext } from '@/middleware';
import { CatalogService, CompanyService } from '@/services';

/** Hồ sơ doanh nghiệp của nhà tuyển dụng (T07.1). */
export default async function CompanyPage() {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const [company, industries] = await Promise.all([
    CompanyService.getDetail(auth.user.id),
    CatalogService.listIndustries(),
  ]);

  return <CompanyProfileSection initial={company} industries={industries} />;
}
