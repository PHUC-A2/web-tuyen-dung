import { notFound } from 'next/navigation';
import { AdminReportDetailSection } from '@/components/admin/AdminReportDetailSection';
import { ApiError } from '@/lib/http';
import { AdminReportService } from '@/services';

/** Trang chi tiết & xử lý báo cáo vi phạm (T19.2 / UC25). */
export default async function AdminReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reportId = Number(id);

  if (!Number.isInteger(reportId) || reportId <= 0) notFound();

  let report;
  try {
    report = await AdminReportService.getDetail(reportId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return <AdminReportDetailSection report={report} />;
}
