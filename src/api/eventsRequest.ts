import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import { clearStoredToken } from '../auth/token';
import {
  ApiClientError,
  getChangePasswordPath,
  readErrorCode,
  setAuthNotice,
  toApiClientError,
} from './errors';
import {
  blockEventsExchange,
  clearEventsToken,
  exchangeEventsSession,
  getEventsToken,
} from '../events-auth/eventsTokenStore';

/**
 * 探索活动系统（huodongxing-backend）专用请求实例。
 * - baseURL 使用 VITE_EVENTS_API_BASE_URL
 * - 仅携带 Events Token，绝不使用 Admin Token，也不读取 Admin Token 的 localStorage
 * - 401 自动重新换票一次并重试原请求一次，最多一次，禁止无限循环
 */
export const EVENTS_MESSAGES = {
  sessionExpired: '探索活动服务登录状态已失效，请重新进入探索运营中心。',
  forbidden: '当前账号没有该操作权限。',
} as const;

const rawBase =
  (import.meta.env.VITE_EVENTS_API_BASE_URL as string | undefined) || '';
const baseURL = rawBase.replace(/\/$/, '');

type RetriableConfig = InternalAxiosRequestConfig & {
  __eventsRetried?: boolean;
};

export const eventsRequest = axios.create({
  baseURL: baseURL || undefined,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

eventsRequest.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getEventsToken();
  config.headers = config.headers ?? {};
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

eventsRequest.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const config = error.config as RetriableConfig | undefined;

    const body = error.response?.data as { message?: string; code?: string } | undefined;
    const code = readErrorCode(body);

    if (code === 'TOKEN_REVOKED') {
      blockEventsExchange();
      clearStoredToken();
      setAuthNotice('登录凭证已失效，请重新登录');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('lda:unauthorized'));
        window.location.assign(
          `${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/login`
        );
      }
      return Promise.reject(
        new ApiClientError('登录凭证已失效，请重新登录', 401, 'TOKEN_REVOKED')
      );
    }

    if (code === 'ACCOUNT_DISABLED') {
      blockEventsExchange();
      clearEventsToken();
      clearStoredToken();
      setAuthNotice('账号已停用，请联系管理员');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('lda:unauthorized'));
        window.location.assign(
          `${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/login`
        );
      }
      return Promise.reject(
        new ApiClientError('账号已停用，请联系管理员', 403, 'ACCOUNT_DISABLED')
      );
    }

    if (code === 'PASSWORD_CHANGE_REQUIRED') {
      blockEventsExchange();
      clearEventsToken();
      if (typeof window !== 'undefined' && !window.location.pathname.endsWith('/change-password')) {
        window.location.assign(getChangePasswordPath());
      }
      return Promise.reject(
        new ApiClientError('请先修改密码后再继续', 403, 'PASSWORD_CHANGE_REQUIRED')
      );
    }

    if (status === 401) {
      // 首次 401：清空 Events Token → 重新换票 → 用新 Token 重试原请求一次
      // （__eventsRetried 保证最多重试一次，二次 401 直接落到会话失效提示，杜绝无限循环）
      if (config && !config.__eventsRetried) {
        config.__eventsRetried = true;
        clearEventsToken();
        let next;
        try {
          next = await exchangeEventsSession();
        } catch {
          // 换票失败 → 会话失效
          clearEventsToken();
          return Promise.reject(
            new ApiClientError(EVENTS_MESSAGES.sessionExpired, 401)
          );
        }
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${next.token}`;
        // 重试请求：透传其真实结果与错误（如再次 401/403/500），不吞掉
        return eventsRequest(config);
      }
      clearEventsToken();
      return Promise.reject(
        new ApiClientError(EVENTS_MESSAGES.sessionExpired, 401)
      );
    }

    if (status === 403) {
      return Promise.reject(new ApiClientError(EVENTS_MESSAGES.forbidden, 403));
    }

    // 其它错误统一转成 ApiClientError，保留 status 供页面按状态映射文案
    return Promise.reject(toApiClientError(error));
  }
);

export default eventsRequest;
