import { BadgeCheck, Bell, Briefcase, FileText, Send, ShieldCheck, XCircle, type LucideIcon } from 'lucide-react';

/**
 * Tiện ích hiển thị thông báo (T16.2 / UC19): chọn icon theo loại và định dạng thời gian
 * tương đối bằng tiếng Việt. Dùng chung cho chuông thông báo (Header/Dashboard) và trang
 * `/notifications`.
 */

/** Icon đại diện cho từng nhóm thông báo. */
export function notificationIcon(type: string): LucideIcon {
  if (type.startsWith('APPLICATION_')) return FileText;
  if (type.startsWith('INVITATION_')) return Send;
  if (type.startsWith('JOB_')) return Briefcase;
  if (type === 'COMPANY_VERIFICATION_APPROVED') return BadgeCheck;
  if (type === 'COMPANY_VERIFICATION_REJECTED') return XCircle;
  if (type === 'COMPANY_VERIFICATION_PENDING') return ShieldCheck;
  return Bell;
}

/** Thời gian tương đối (vừa xong / x phút trước / …); quá 7 ngày hiển thị ngày cụ thể. */
export function formatNotificationTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const diff = Date.now() - date.getTime();

  if (diff < minute) return 'Vừa xong';
  if (diff < hour) return `${Math.floor(diff / minute)} phút trước`;
  if (diff < day) return `${Math.floor(diff / hour)} giờ trước`;
  if (diff < day * 7) return `${Math.floor(diff / day)} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}
