import request from '../request';
import { ApiClientError, toApiClientError } from '../errors';
import type { EventsExchangeResult } from '../../events-auth/types';

/**
 * 主办方换票。请求体必须是空对象，组织 ID 由后端从账号绑定读取。
 */
export async function exchangeOrganizerToken(): Promise<EventsExchangeResult> {
  try {
    const { data } = await request.post<{
      success: boolean;
      message?: string;
      code?: string;
      data?: {
        token: string;
        expiresIn: number;
        organizationId?: number | null;
        user?: { externalAdminId?: string | number; role?: string };
        permissions?: string[];
      };
    }>('/api/admin/organizer/exchange-token', {});

    if (!data?.success || !data.data?.token) {
      throw new ApiClientError(data?.message || '换取主办方活动凭证失败', 400, data?.code);
    }

    const payload = data.data;
    return {
      token: payload.token,
      expiresIn: Number(payload.expiresIn) > 0 ? Number(payload.expiresIn) : 1800,
      user: {
        externalAdminId: String(payload.user?.externalAdminId ?? ''),
        role: String(payload.user?.role ?? 'organizer'),
      },
      permissions: Array.isArray(payload.permissions) ? payload.permissions.map(String) : [],
    };
  } catch (err) {
    throw toApiClientError(err);
  }
}
