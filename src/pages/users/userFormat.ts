import type { AccountType, UserMembership } from '../../types/users';

export const EMPTY_TEXT = '—';
export const NO_DATA_TEXT = '暂无数据';
export const UNKNOWN_REGION = '未知';

const BEIJING_TZ = 'Asia/Shanghai';

const TIER_LABELS: Record<string, string> = {
  free: '免费',
  founder: '创始会员',
  plus: 'Plus',
  pro: 'Pro',
};

const STATUS_LABELS: Record<string, string> = {
  active: '有效',
  expired: '已过期',
  canceled: '已取消',
  cancelled: '已取消',
  inactive: '未开通',
};

export function formatDateTime(
  value: string | null | undefined,
  empty: string = EMPTY_TEXT
): string {
  if (!value) return empty;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return empty;
  const formatted = new Intl.DateTimeFormat('sv-SE', {
    timeZone: BEIJING_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return formatted.replace('T', ' ').replace(',', '');
}

export function formatPresenceTime(value: string | null | undefined): string {
  return formatDateTime(value, NO_DATA_TEXT);
}

function placePart(value: string | null | undefined): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text === '' ? null : text;
}

export function formatPlaceField(value: string | null | undefined): string {
  const text = placePart(value);
  if (!text) return UNKNOWN_REGION;
  return text;
}

export function formatRegion(
  country: string | null | undefined,
  province: string | null | undefined,
  city: string | null | undefined
): string {
  const parts = [placePart(country), placePart(province), placePart(city)];
  if (parts.every((part) => part == null || part === UNKNOWN_REGION)) return UNKNOWN_REGION;
  return parts.filter((part): part is string => Boolean(part)).join(' · ');
}

export function formatDuration(
  seconds: number | null | undefined,
  lastActiveAt?: string | null
): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return NO_DATA_TEXT;
  const hasActivity = Boolean(lastActiveAt);
  if (seconds === 0 && !hasActivity) return NO_DATA_TEXT;
  if (seconds > 0 && seconds < 60) return '不足1分钟';
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0 && minutes === 0) return NO_DATA_TEXT;
  if (hours === 0) return `${minutes}分钟`;
  if (minutes === 0) return `${hours}小时`;
  return `${hours}小时 ${minutes}分钟`;
}

export function formatCount(value: number | null | undefined): string {
  if (value == null) return EMPTY_TEXT;
  return value.toLocaleString('zh-CN');
}

export function displayName(nickname: string | null | undefined, fallback = '未设置昵称'): string {
  const name = nickname?.trim();
  return name || fallback;
}

export function accountTypeLabel(accountType: AccountType | null | undefined): string {
  if (accountType === 'test') return '测试账号';
  if (accountType === 'normal') return '正式用户';
  return EMPTY_TEXT;
}

export function isTestAccount(accountType: AccountType | null | undefined): boolean {
  return accountType === 'test';
}

export function membershipTierLabel(tier: string | null | undefined): string {
  if (!tier) return EMPTY_TEXT;
  return TIER_LABELS[tier] || TIER_LABELS[tier.toLowerCase()] || tier;
}

export function membershipStatusLabel(status: string | null | undefined): string {
  if (!status) return EMPTY_TEXT;
  return STATUS_LABELS[status] || STATUS_LABELS[status.toLowerCase()] || status;
}

export function membershipStatusTone(
  membership: UserMembership | null
): 'success' | 'warning' | 'danger' | 'neutral' {
  if (!membership?.status) return 'neutral';
  const status = membership.status.toLowerCase();
  if (status === 'active') return 'success';
  if (status === 'expired') return 'warning';
  if (status === 'canceled' || status === 'cancelled') return 'danger';
  return 'neutral';
}

export function membershipSummary(membership: UserMembership | null): string {
  if (!membership) return EMPTY_TEXT;
  const tier = membershipTierLabel(membership.tier);
  const status = membershipStatusLabel(membership.status);
  if (tier === EMPTY_TEXT && status === EMPTY_TEXT) return EMPTY_TEXT;
  if (tier === EMPTY_TEXT) return status;
  if (status === EMPTY_TEXT) return tier;
  return `${tier} · ${status}`;
}
