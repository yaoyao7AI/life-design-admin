import type { AxiosError } from 'axios';

/** 面向用户的鉴权 / 权限错误，不透传服务器内部原文 */
export class ApiClientError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export const AUTH_MESSAGES = {
  unauthorized: '登录状态已失效，请重新登录',
  forbidden: '当前账号没有该操作权限',
  forbiddenAccount: '当前账号无权访问或已被禁用，请重新登录',
  loginFailed: '账号或密码错误',
  network: '网络异常，请稍后重试',
} as const;

const AUTH_NOTICE_KEY = 'lda_auth_notice';

export function setAuthNotice(message: string): void {
  try {
    sessionStorage.setItem(AUTH_NOTICE_KEY, message);
  } catch {
    // ignore
  }
}

export function consumeAuthNotice(): string | null {
  try {
    const msg = sessionStorage.getItem(AUTH_NOTICE_KEY);
    if (msg) sessionStorage.removeItem(AUTH_NOTICE_KEY);
    return msg;
  } catch {
    return null;
  }
}

const KNOWN_ERROR_CODES = [
  'TOKEN_REVOKED',
  'ACCOUNT_DISABLED',
  'PASSWORD_CHANGE_REQUIRED',
  'ORGANIZATION_NOT_APPROVED',
  'ORGANIZATION_NOT_OPENABLE',
  'ORGANIZATION_NOT_FOUND',
  'INVALID_CREDENTIALS',
  'VALIDATION_ERROR',
] as const;

export function readErrorCode(body?: {
  message?: string;
  code?: string;
}): string | undefined {
  if (!body) return undefined;
  if (body.code && KNOWN_ERROR_CODES.includes(body.code as (typeof KNOWN_ERROR_CODES)[number])) {
    return body.code;
  }
  if (
    body.message &&
    KNOWN_ERROR_CODES.includes(body.message as (typeof KNOWN_ERROR_CODES)[number])
  ) {
    return body.message;
  }
  return body.code;
}

export function messageForAuthCode(code: string | undefined, fallback: string): string {
  if (code === 'TOKEN_REVOKED') return '登录凭证已失效，请重新登录';
  if (code === 'ACCOUNT_DISABLED') return '账号已停用，请联系管理员';
  if (code === 'PASSWORD_CHANGE_REQUIRED') return '请先修改密码后再继续';
  if (code === 'ORGANIZATION_NOT_APPROVED') return '所属主办方尚未通过认证，暂时不能登录';
  if (code === 'INVALID_CREDENTIALS') return '账号或密码错误';
  return fallback;
}

function pickSafeClientMessage(
  status: number,
  bodyMessage?: string,
  code?: string
): string {
  const known = messageForAuthCode(code, '');
  if (known) return known;
  if (status === 401) return AUTH_MESSAGES.unauthorized;
  if (status === 403) return AUTH_MESSAGES.forbidden;
  if (status === 400 || status === 404 || status === 409 || status === 422) {
    if (
      bodyMessage &&
      bodyMessage.length < 80 &&
      !/sql|stack|error:|exception/i.test(bodyMessage)
    ) {
      return bodyMessage;
    }
  }
  return AUTH_MESSAGES.network;
}

export function toApiClientError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;

  const ax = error as AxiosError<{ message?: string; code?: string }>;
  if (ax?.isAxiosError) {
    if (!ax.response) {
      return new ApiClientError(AUTH_MESSAGES.network, 0);
    }
    const status = ax.response.status;
    const bodyMessage = ax.response.data?.message;
    const code = readErrorCode(ax.response.data);
    return new ApiClientError(
      pickSafeClientMessage(status, bodyMessage, code),
      status,
      code
    );
  }

  if (error instanceof Error) {
    return new ApiClientError(error.message || AUTH_MESSAGES.network, 0);
  }

  return new ApiClientError(AUTH_MESSAGES.network, 0);
}

export function getAppPath(path: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}

export function getLoginPath(): string {
  return getAppPath('/login');
}

export function getChangePasswordPath(): string {
  return getAppPath('/change-password');
}
