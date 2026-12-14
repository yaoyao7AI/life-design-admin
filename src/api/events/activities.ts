import eventsRequest from '../eventsRequest';
import { toApiClientError } from '../errors';

export type ActivityStatus = 'draft' | 'published' | 'ended' | string;

export interface Activity {
  id: number | string;
  organization_id?: number | string | null;
  title: string;
  start_time?: string | null;
  end_time?: string | null;
  location?: string | null;
  description?: string | null;
  status: ActivityStatus;
  created_at?: string | null;
}

export interface ActivityInput {
  title: string;
  start_time?: string;
  end_time?: string;
  location?: string;
  description?: string;
  status?: ActivityStatus;
}

export interface ActivityQuery {
  page?: number;
  pageSize?: number;
  status?: string;
  keyword?: string;
}

export interface ActivityPage {
  list: Activity[];
  total: number;
  page: number;
  pageSize: number;
}

function normalizeActivity(raw: Record<string, unknown>): Activity {
  return {
    id: (raw.id as number | string) ?? '',
    organization_id: (raw.organization_id as number | string | null) ?? null,
    title: String(raw.title ?? raw.name ?? ''),
    start_time: (raw.start_time as string | null) ?? null,
    end_time: (raw.end_time as string | null) ?? null,
    location: (raw.location as string | null) ?? null,
    description: (raw.description as string | null) ?? null,
    status: String(raw.status ?? 'draft'),
    created_at: (raw.created_at as string | null) ?? null,
  };
}

/** 去掉调用方可能带上的组织字段，组织归属只由活动服务按令牌决定。 */
function withoutOrganization(input: ActivityInput): ActivityInput {
  const body: ActivityInput & { organization_id?: unknown; org_id?: unknown } = { ...input };
  delete body.organization_id;
  delete body.org_id;
  return body;
}

export async function getActivities(params: ActivityQuery = {}): Promise<ActivityPage> {
  try {
    const query: Record<string, unknown> = {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    };
    if (params.status) query.status = params.status;
    if (params.keyword?.trim()) query.keyword = params.keyword.trim();
    const { data } = await eventsRequest.get('/api/activities', { params: query });
    const payload = (data?.data ?? {}) as Record<string, unknown>;
    const list = Array.isArray(payload.list)
      ? (payload.list as Record<string, unknown>[]).map(normalizeActivity)
      : [];
    return {
      list,
      total: Number(payload.total) || 0,
      page: Number(payload.page) || params.page || 1,
      pageSize: Number(payload.pageSize) || params.pageSize || 10,
    };
  } catch (err) {
    throw toApiClientError(err);
  }
}

export async function getActivity(id: number | string): Promise<Activity> {
  try {
    const { data } = await eventsRequest.get(`/api/activities/${id}`);
    return normalizeActivity((data?.data ?? {}) as Record<string, unknown>);
  } catch (err) {
    throw toApiClientError(err);
  }
}

export async function createActivity(input: ActivityInput): Promise<Activity> {
  try {
    const { data } = await eventsRequest.post('/api/activities', withoutOrganization(input));
    return normalizeActivity((data?.data ?? {}) as Record<string, unknown>);
  } catch (err) {
    throw toApiClientError(err);
  }
}

/** 总部创建时必须指定组织。主办方创建仍走 createActivity，由服务端写入绑定组织。 */
export async function createHeadquartersActivity(
  input: ActivityInput & { organization_id: number }
): Promise<Activity> {
  try {
    const body: Record<string, unknown> = {
      title: input.title,
      status: input.status ?? 'draft',
      organization_id: input.organization_id,
    };
    if (input.start_time) body.start_time = input.start_time;
    if (input.end_time) body.end_time = input.end_time;
    if (input.location) body.location = input.location;
    if (input.description) body.description = input.description;
    const { data } = await eventsRequest.post('/api/activities', body);
    return normalizeActivity((data?.data ?? {}) as Record<string, unknown>);
  } catch (err) {
    throw toApiClientError(err);
  }
}

export async function updateActivity(
  id: number | string,
  input: Partial<ActivityInput>
): Promise<Activity> {
  try {
    const { data } = await eventsRequest.put(
      `/api/activities/${id}`,
      withoutOrganization(input as ActivityInput)
    );
    return normalizeActivity((data?.data ?? {}) as Record<string, unknown>);
  } catch (err) {
    throw toApiClientError(err);
  }
}
