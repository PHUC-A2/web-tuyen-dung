import {
  BadgeCheck,
  Bell,
  Bookmark,
  Briefcase,
  Building,
  FileText,
  Flag,
  FolderTree,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface SidebarNavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface SidebarNavGroup {
  /** Tiêu đề nhóm; ẩn khi sidebar thu gọn. */
  title?: string;
  items: SidebarNavItem[];
}

/** Điều hướng khu vực quản trị (/admin). */
export const ADMIN_NAV: SidebarNavGroup[] = [
  {
    title: 'Tổng quan',
    items: [{ key: 'overview', label: 'Bảng điều khiển', href: '/admin', icon: LayoutDashboard }],
  },
  {
    title: 'Quản lý',
    items: [
      { key: 'users', label: 'Người dùng', href: '/admin/users', icon: Users },
      { key: 'companies', label: 'Doanh nghiệp', href: '/admin/companies', icon: Building },
      { key: 'jobs', label: 'Tin tuyển dụng', href: '/admin/jobs', icon: Briefcase },
      { key: 'applications', label: 'Ứng tuyển', href: '/admin/applications', icon: Inbox },
    ],
  },
  {
    title: 'Danh mục',
    items: [
      { key: 'universities', label: 'Trường học', href: '/admin/universities', icon: GraduationCap },
      { key: 'majors', label: 'Ngành học', href: '/admin/majors', icon: GraduationCap },
      { key: 'skills', label: 'Kỹ năng', href: '/admin/skills', icon: Sparkles },
      { key: 'industries', label: 'Lĩnh vực', href: '/admin/industries', icon: FolderTree },
    ],
  },
  {
    title: 'Hệ thống',
    items: [
      { key: 'matching', label: 'Cấu hình Matching', href: '/admin/matching', icon: SlidersHorizontal },
      { key: 'reports', label: 'Báo cáo vi phạm', href: '/admin/reports', icon: Flag },
      { key: 'audit-logs', label: 'Nhật ký hệ thống', href: '/admin/audit-logs', icon: ScrollText },
    ],
  },
];

/** Điều hướng Dashboard khu vực Client (/dashboard) — dành cho sinh viên. */
export const DASHBOARD_NAV: SidebarNavGroup[] = [
  {
    title: 'Tổng quan',
    items: [{ key: 'overview', label: 'Bảng điều khiển', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Hồ sơ & CV',
    items: [
      { key: 'profile', label: 'Hồ sơ của tôi', href: '/profile', icon: User },
      { key: 'resumes', label: 'CV của tôi', href: '/cv', icon: FileText },
    ],
  },
  {
    title: 'Việc làm',
    items: [
      { key: 'matches', label: 'Việc làm phù hợp', href: '/matching', icon: Sparkles },
      { key: 'saved', label: 'Việc làm đã lưu', href: '/dashboard/saved', icon: Briefcase },
      { key: 'applications', label: 'Đơn ứng tuyển', href: '/applications', icon: Inbox },
      { key: 'invitations', label: 'Lời mời', href: '/invitations', icon: Bell },
    ],
  },
];

/** Điều hướng khu vực nhà tuyển dụng (/company) — dành cho tài khoản Employer. */
export const EMPLOYER_NAV: SidebarNavGroup[] = [
  {
    title: 'Tổng quan',
    items: [{ key: 'overview', label: 'Bảng điều khiển', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Doanh nghiệp',
    items: [
      { key: 'company', label: 'Hồ sơ doanh nghiệp', href: '/company', icon: Building },
      { key: 'verification', label: 'Xác minh doanh nghiệp', href: '/company/verification', icon: BadgeCheck },
    ],
  },
  {
    title: 'Tuyển dụng',
    items: [
      { key: 'jobs', label: 'Tin tuyển dụng', href: '/company/jobs', icon: Briefcase },
      { key: 'candidates', label: 'Ứng viên', href: '/company/candidates', icon: Users },
      { key: 'matching', label: 'Gợi ý ứng viên', href: '/company/matching', icon: Sparkles },
    ],
  },
  {
    title: 'Ứng tuyển',
    items: [
      { key: 'applications', label: 'Đơn ứng tuyển', href: '/company/applications', icon: Inbox },
      { key: 'invitations', label: 'Lời mời đã gửi', href: '/company/invitations', icon: Bell },
      { key: 'saved', label: 'Hồ sơ đã lưu', href: '/company/saved', icon: Bookmark },
    ],
  },
];

/** Xác định mục menu đang hoạt động dựa trên đường dẫn hiện tại. */
export function resolveActiveKey(groups: SidebarNavGroup[], pathname: string): string | undefined {
  let matched: SidebarNavItem | undefined;

  for (const group of groups) {
    for (const item of group.items) {
      const isMatch =
        pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
      if (isMatch && (!matched || item.href.length > matched.href.length)) {
        matched = item;
      }
    }
  }

  return matched?.key;
}
