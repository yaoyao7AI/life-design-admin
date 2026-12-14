export function activityStatusLabel(status: string): string {
  if (status === 'draft') return '草稿';
  if (status === 'published') return '已发布';
  if (status === 'ended') return '已结束';
  return status || '-';
}

export function activityStatusTone(status: string): 'neutral' | 'success' | 'warning' {
  if (status === 'published') return 'success';
  if (status === 'draft') return 'warning';
  return 'neutral';
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function hasTimeZone(value: string): boolean {
  return /[zZ]$|[+-]\d{2}:?\d{2}$/.test(value);
}

function toLocalDate(value?: string | null): Date | null {
  if (!value) return null;
  const text = String(value).trim();
  if (!text) return null;
  const date = new Date(hasTimeZone(text) ? text : text.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatEventWhen(value?: string | null): string {
  const date = toLocalDate(value);
  if (!date) return '-';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function toDateTimeInput(value?: string | null): string {
  const date = toLocalDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function toApiDateTime(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.replace('T', ' ');
  return normalized.length === 16 ? `${normalized}:00` : normalized;
}
