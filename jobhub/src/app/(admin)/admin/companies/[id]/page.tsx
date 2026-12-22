import { notFound } from 'next/navigation';
import { AdminCompanyDetailSection } from '@/components/admin/AdminCompanyDetailSection';
import { ApiError } from '@/lib/http';
import { AdminCompanyService } from '@/services';

/** Trang chi tiết & xác minh hồ sơ doanh nghiệp (T17.2 / UC21). */
export default async function AdminCompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const companyId = Number(id);

  if (!Number.isInteger(companyId) || companyId <= 0) notFound();

  let company;
  try {
    company = await AdminCompanyService.getDetail(companyId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return <AdminCompanyDetailSection company={company} />;
}
