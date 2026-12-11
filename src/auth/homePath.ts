import type { AdminUser } from './types';

/** 登录后的落点。组织 ID 只来自账号资料，不参与这里的判断。 */
export function homePathFor(user: AdminUser | null | undefined): string {
  if (!user) return '/login';
  if (user.mustChangePassword) return '/change-password';
  if (user.role === 'organizer') return '/organizer/activities';
  return '/console';
}
