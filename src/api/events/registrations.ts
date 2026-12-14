import eventsRequest from '../eventsRequest';
import { toApiClientError } from '../errors';

export interface ActivityRegistration {
  id: number | string;
  activity_id?: number | string | null;
  user_name?: string | null;
  user_phone?: string | null;
  created_at?: string | null;
}

function normalizeRegistration(raw: Record<string, unknown>): ActivityRegistration {
  return {
    id: (raw.id as number | string) ?? '',
    activity_id: (raw.activity_id as number | string | null) ?? null,
    user_name: (raw.user_name as string | null) ?? (raw.name as string | null) ?? null,
    user_phone:
      (raw.user_phone as string | null) ??
      (raw.phone as string | null) ??
      (raw.mobile as string | null) ??
      null,
    created_at: (raw.created_at as string | null) ?? null,
  };
}

/** 主办方接口返回数组；若总部形态带 list，同样收下。不追加未约定的查询字段。 */
export async function getActivityRegistrations(): Promise<ActivityRegistration[]> {
  try {
    const { data } = await eventsRequest.get('/api/activity_registrations');
    const payload = data?.data;
    const rows = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as { list?: unknown })?.list)
        ? (payload as { list: unknown[] }).list
        : [];
    return (rows as Record<string, unknown>[]).map(normalizeRegistration);
  } catch (err) {
    throw toApiClientError(err);
  }
}

export async function getActivityRegistration(
  id: number | string
): Promise<ActivityRegistration> {
  try {
    const { data } = await eventsRequest.get(`/api/activity_registrations/${id}`);
    return normalizeRegistration((data?.data ?? {}) as Record<string, unknown>);
  } catch (err) {
    throw toApiClientError(err);
  }
}
