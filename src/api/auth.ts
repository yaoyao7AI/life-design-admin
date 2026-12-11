import request from './request';
import type {
  AdminUser,
  AuthApiResponse,
  AuthMeData,
  LoginPayload,
  LoginResult,
} from '../auth/types';
import { getStoredToken } from '../auth/token';
import {
  AUTH_MESSAGES,
  ApiClientError,
  toApiClientError,
} from './errors';
import {
  isAuthMockEnabled,
  mockGetMe,
  mockLogin,
  mockLogout,
} from '../mocks/authMock';

const AUTH_BASE = '/api/admin/auth';

export type EventsRevokeState = 'applied' | 'pending' | 'skipped';

function normalizeUser(user: Partial<AdminUser> & Pick<AdminUser, 'id' | 'name' | 'role'>): AdminUser {
  const organizationId =
    user.organizationId == null || user.organizationId === undefined
      ? null
      : Number(user.organizationId);
  return {
    id: user.id,
    name: user.name,
    identifier: user.identifier,
    username: user.username ?? null,
    phone: user.phone ?? null,
    email: user.email ?? null,
    role: user.role,
    organizationId: Number.isInteger(organizationId) ? organizationId : null,
    mustChangePassword: Boolean(user.mustChangePassword),
  };
}

/**
 * 登录参数集中在此模块。页面只传 LoginPayload，不散落字段名。
 * 成功响应一律按 data.token / data.user / data.permissions 读取。
 */
export async function login(payload: LoginPayload): Promise<LoginResult> {
  if (isAuthMockEnabled()) {
    return mockLogin(payload.identifier, payload.password);
  }

  try {
    const { data } = await request.post<
      AuthApiResponse<{
        token: string;
        user: LoginResult['user'];
        permissions: string[];
      }>
    >(`${AUTH_BASE}/login`, {
      identifier: payload.identifier,
      password: payload.password,
    });

    if (!data?.success || !data.data?.token) {
      throw new ApiClientError(
        data?.message || AUTH_MESSAGES.loginFailed,
        400
      );
    }

    return {
      token: data.data.token,
      user: normalizeUser(data.data.user),
      permissions: data.data.permissions ?? [],
    };
  } catch (err) {
    const client = toApiClientError(err);
    if (client.status === 401 || client.status === 400) {
      throw new ApiClientError(
        client.message === AUTH_MESSAGES.unauthorized
          ? AUTH_MESSAGES.loginFailed
          : client.message || AUTH_MESSAGES.loginFailed,
        client.status
      );
    }
    throw client;
  }
}

export async function getMe(): Promise<AuthMeData> {
  if (isAuthMockEnabled()) {
    const token = getStoredToken();
    if (!token) throw new ApiClientError(AUTH_MESSAGES.unauthorized, 401);
    return mockGetMe(token);
  }

  try {
    const { data } = await request.get<AuthApiResponse<AuthMeData>>(
      `${AUTH_BASE}/me`
    );

    if (!data?.success || !data.data?.user) {
      throw new ApiClientError(
        data?.message || AUTH_MESSAGES.unauthorized,
        401
      );
    }

    return {
      user: normalizeUser(data.data.user),
      permissions: data.data.permissions ?? [],
    };
  } catch (err) {
    throw toApiClientError(err);
  }
}

/**
 * 无论后端是否成功，调用方必须清理本地态并跳转登录页。
 */
export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<LoginResult & { eventsRevoke: EventsRevokeState | null }> {
  if (isAuthMockEnabled()) {
    const me = await getMe();
    return {
      token: getStoredToken() || '',
      user: { ...me.user, mustChangePassword: false },
      permissions: me.permissions,
      eventsRevoke: 'applied',
    };
  }

  try {
    const { data } = await request.post<
      AuthApiResponse<{
        token: string;
        user: LoginResult['user'];
        permissions: string[];
        eventsRevoke?: EventsRevokeState;
      }>
    >(`${AUTH_BASE}/change-password`, {
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
    });

    if (!data?.success || !data.data?.token || !data.data.user) {
      throw new ApiClientError(data?.message || '修改密码失败', 400, data?.code);
    }

    const revoke = data.data.eventsRevoke;
    return {
      token: data.data.token,
      user: normalizeUser(data.data.user),
      permissions: data.data.permissions ?? [],
      eventsRevoke:
        revoke === 'applied' || revoke === 'pending' || revoke === 'skipped' ? revoke : null,
    };
  } catch (err) {
    throw toApiClientError(err);
  }
}

export async function logout(): Promise<void> {
  if (isAuthMockEnabled()) {
    await mockLogout();
    return;
  }

  try {
    await request.post(`${AUTH_BASE}/logout`);
  } catch {
    // 后端失败仍由调用方清理本地 token
  }
}
