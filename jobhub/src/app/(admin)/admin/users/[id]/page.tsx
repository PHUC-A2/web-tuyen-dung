import { notFound } from 'next/navigation';
import { AdminUserDetailSection } from '@/components/admin/AdminUserDetailSection';
import { ApiError } from '@/lib/http';
import { AdminUserService } from '@/services';

/** Trang chi tiết tài khoản người dùng (T17.1 / UC20). */
export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = Number(id);

  if (!Number.isInteger(userId) || userId <= 0) notFound();

  let user;
  try {
    user = await AdminUserService.getDetail(userId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return <AdminUserDetailSection user={user} />;
}
