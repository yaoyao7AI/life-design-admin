import type { UserMembership } from '../../types/users';

export const EMPTY_TEXT = '—';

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

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return EMPTY_TEXT;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return EMPTY_TEXT;
  return date.toLocaleString('zh-CN', { hour12: false });
}

export function formatCount(value: number | null | undefined): string {
  if (value == null) return EMPTY_TEXT;
  return value.toLocaleString('zh-CN');
}

export function displayName(nickname: string | null | undefined, fallback = '未设置昵称'): string {
  const name = nickname?.trim();
  return name || fallback;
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
