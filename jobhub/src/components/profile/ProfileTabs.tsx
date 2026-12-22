'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Briefcase, FolderGit2, GraduationCap, Heart, Sparkles, User } from 'lucide-react';
import { Tabs, type TabItem } from '@/components/ui';

/** Điều hướng giữa các mục hồ sơ sinh viên (T04 + T05) bằng tab. */
const ITEMS: TabItem[] = [
  { key: '/profile', label: 'Thông tin cá nhân', icon: <User className="h-4 w-4" aria-hidden="true" /> },
  { key: '/profile/education', label: 'Học vấn', icon: <GraduationCap className="h-4 w-4" aria-hidden="true" /> },
  { key: '/profile/skills', label: 'Kỹ năng', icon: <Sparkles className="h-4 w-4" aria-hidden="true" /> },
  { key: '/profile/experiences', label: 'Kinh nghiệm', icon: <Briefcase className="h-4 w-4" aria-hidden="true" /> },
  { key: '/profile/projects', label: 'Dự án', icon: <FolderGit2 className="h-4 w-4" aria-hidden="true" /> },
  {
    key: '/profile/preferences',
    label: 'Hình thức làm việc',
    icon: <Heart className="h-4 w-4" aria-hidden="true" />,
  },
];

export function ProfileTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const active = ITEMS.find((item) => item.key === pathname)?.key ?? '/profile';

  return (
    <Tabs
      items={ITEMS}
      value={active}
      onChange={(key) => router.push(key)}
      className="overflow-x-auto"
    />
  );
}
