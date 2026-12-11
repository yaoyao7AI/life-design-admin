import type { IconName } from '../components/ui/Icon';

export interface OrganizerNavItem {
  key: string;
  label: string;
  path: string;
  icon?: IconName;
}

export const organizerNavItems: OrganizerNavItem[] = [
  {
    key: 'activities',
    label: '我的活动',
    path: '/organizer/activities',
    icon: 'layers',
  },
  {
    key: 'registrations',
    label: '报名记录',
    path: '/organizer/registrations',
    icon: 'inbox',
  },
  {
    key: 'password',
    label: '修改密码',
    path: '/change-password',
    icon: 'settings',
  },
];

export function findOrganizerNav(pathname: string): OrganizerNavItem | undefined {
  return organizerNavItems.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`)
  );
}
