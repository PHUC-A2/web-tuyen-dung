import { redirect } from 'next/navigation';
import { NotificationListSection, type NotificationReadFilter } from '@/components/notification/NotificationListSection';
import { validateNotificationListQuery } from '@/lib/validation';
import { getServerAuthContext } from '@/middleware';
import { NotificationService } from '@/services';

/** Trang danh sách thông báo của người dùng (T16.2 / UC19). */
export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((entry) => params.append(key, entry));
    else if (typeof value === 'string') params.append(key, value);
  }

  const query = validateNotificationListQuery(params);
  const result = await NotificationService.listMine(auth.user.id, query);
  const filter: NotificationReadFilter =
    query.isRead === true ? 'READ' : query.isRead === false ? 'UNREAD' : 'ALL';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Thông báo</h2>
        <p className="text-body-sm text-text-secondary">
          Theo dõi các cập nhật về ứng tuyển, lời mời và trạng thái tài khoản của bạn.
        </p>
      </div>

      <NotificationListSection initial={result} filter={filter} />
    </div>
  );
}
