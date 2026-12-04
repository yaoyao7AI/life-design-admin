import request from './request';
import type {
  AccountType,
  AdminUserDetail,
  AdminUserListItem,
  UserClassification,
  UserCounts,
  UserListQuery,
  UserListResult,
  UserMembership,
  UserPresence,
} from '../types/users';

const USERS_BASE = '/api/admin/users';

type BackendRecord = Record<string, unknown>;

const toStr = (value: unknown, fallback = '') =>
  value == null ? fallback : String(value);

const toCount = (value: unknown): number | null => {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const unwrap = <T>(raw: unknown): T => {
  if (raw && typeof raw === 'object' && 'data' in (raw as object)) {
    return (raw as { data: T }).data;
  }
  return raw as T;
};

export const parseUsersApiError = (error: unknown, fallback = '请求失败，请稍后重试。') => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const message = (error as { response?: { data?: { message?: string } } })
      .response?.data?.message;
    if (message && message !== 'INTERNAL_ERROR') return message;
  }
  return error instanceof Error ? error.message : fallback;
};

const emptyCounts = (): UserCounts => ({
  visionBoards: null,
  visionElements: null,
  longTermPlans: null,
  longTermActivities: null,
  todosTotal: null,
  todosCompleted: null,
  todosOpen: null,
  knowledgeSources: null,
  knowledgeCards: null,
  weeklyReports: null,
  favorites: null,
});

const fromCounts = (raw: BackendRecord | undefined): UserCounts => {
  const source = raw ?? {};
  return {
    visionBoards: toCount(source.vision_boards ?? source.visionBoards),
    visionElements: toCount(source.vision_elements ?? source.visionElements),
    longTermPlans: toCount(source.long_term_plans ?? source.longTermPlans),
    longTermActivities: toCount(source.long_term_activities ?? source.longTermActivities),
    todosTotal: toCount(source.todos_total ?? source.todosTotal),
    todosCompleted: toCount(source.todos_completed ?? source.todosCompleted),
    todosOpen: toCount(source.todos_open ?? source.todosOpen),
    knowledgeSources: toCount(source.knowledge_sources ?? source.knowledgeSources),
    knowledgeCards: toCount(source.knowledge_cards ?? source.knowledgeCards),
    weeklyReports: toCount(source.weekly_reports ?? source.weeklyReports),
    favorites: toCount(source.favorites),
  };
};

const fromMembership = (raw: unknown): UserMembership | null => {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as BackendRecord;
  const tier = row.tier == null || row.tier === '' ? null : toStr(row.tier);
  const status = row.status == null || row.status === '' ? null : toStr(row.status);
  const startAt = row.start_at == null && row.startAt == null ? null : toStr(row.start_at ?? row.startAt);
  const endAt = row.end_at == null && row.endAt == null ? null : toStr(row.end_at ?? row.endAt);
  if (!tier && !status && !startAt && !endAt) return null;
  return { tier, status, startAt, endAt };
};

const toNullableText = (value: unknown): string | null => {
  if (value == null || value === '') return null;
  const text = String(value).trim();
  return text === '' ? null : text;
};

const toSeconds = (value: unknown): number | null => {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const asRecord = (value: unknown): BackendRecord =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as BackendRecord) : {};

const fromAccountType = (value: unknown): AccountType | null => {
  const text = String(value ?? '').trim().toLowerCase();
  if (text === 'normal' || text === 'test') return text;
  return null;
};

const fromClassification = (raw: unknown): UserClassification | null => {
  const source = asRecord(raw);
  if (Object.keys(source).length === 0) return null;
  return {
    ready: source.ready === true,
    all: toCount(source.all ?? source.total),
    normal: toCount(source.normal),
    test: toCount(source.test),
  };
};

const fromPresence = (raw: BackendRecord): UserPresence => ({
  country: toNullableText(raw.country),
  province: toNullableText(raw.province),
  city: toNullableText(raw.city),
  lastLoginAt: toNullableText(raw.last_login_at ?? raw.lastLoginAt),
  lastActiveAt: toNullableText(raw.last_active_at ?? raw.lastActiveAt),
  totalActiveSeconds: toSeconds(raw.total_active_seconds ?? raw.totalActiveSeconds),
  locationUpdatedAt: toNullableText(raw.location_updated_at ?? raw.locationUpdatedAt),
  activeSeconds7d: toSeconds(raw.active_seconds_7d ?? raw.activeSeconds7d),
  activeSeconds30d: toSeconds(raw.active_seconds_30d ?? raw.activeSeconds30d),
});

const fromListItem = (raw: BackendRecord): AdminUserListItem => {
  const presence = fromPresence(raw);
  return {
    id: toStr(raw.id),
    accountType: fromAccountType(raw.account_type ?? raw.accountType),
    phone: raw.phone == null || raw.phone === '' ? null : toStr(raw.phone),
    nickname: raw.nickname == null || raw.nickname === '' ? null : toStr(raw.nickname),
    avatar: raw.avatar == null || raw.avatar === '' ? null : toStr(raw.avatar),
    createdAt: raw.created_at == null && raw.createdAt == null ? null : toStr(raw.created_at ?? raw.createdAt),
    country: presence.country,
    province: presence.province,
    city: presence.city,
    lastLoginAt: presence.lastLoginAt,
    lastActiveAt: presence.lastActiveAt,
    totalActiveSeconds: presence.totalActiveSeconds,
    counts: fromCounts((raw.counts as BackendRecord) ?? emptyCounts()),
    membership: fromMembership(raw.membership),
  };
};

const fromDetail = (raw: BackendRecord): AdminUserDetail => {
  const vision = asRecord(raw.vision);
  const longTerm = asRecord(raw.long_term ?? raw.longTerm);
  const todos = asRecord(raw.todos);
  const knowledge = asRecord(raw.knowledge);
  const growth = asRecord(raw.growth);
  const presence = fromPresence(raw);
  return {
    id: toStr(raw.id),
    accountType: fromAccountType(raw.account_type ?? raw.accountType),
    phone: raw.phone == null || raw.phone === '' ? null : toStr(raw.phone),
    nickname: raw.nickname == null || raw.nickname === '' ? null : toStr(raw.nickname),
    avatar: raw.avatar == null || raw.avatar === '' ? null : toStr(raw.avatar),
    createdAt: raw.created_at == null && raw.createdAt == null ? null : toStr(raw.created_at ?? raw.createdAt),
    country: presence.country,
    province: presence.province,
    city: presence.city,
    locationUpdatedAt: presence.locationUpdatedAt,
    lastLoginAt: presence.lastLoginAt,
    lastActiveAt: presence.lastActiveAt,
    totalActiveSeconds: presence.totalActiveSeconds,
    activeSeconds7d: presence.activeSeconds7d,
    activeSeconds30d: presence.activeSeconds30d,
    vision: {
      boards: toCount(vision.boards ?? vision.vision_boards),
      elements: toCount(vision.elements ?? vision.vision_elements),
    },
    longTerm: {
      plans: toCount(longTerm.plans ?? longTerm.long_term_plans),
      activities: toCount(longTerm.activities ?? longTerm.long_term_activities),
    },
    todos: {
      total: toCount(todos.total ?? todos.todos_total),
      completed: toCount(todos.completed ?? todos.todos_completed),
      open: toCount(todos.open ?? todos.todos_open),
    },
    knowledge: {
      sources: toCount(knowledge.sources ?? knowledge.knowledge_sources),
      cards: toCount(knowledge.cards ?? knowledge.knowledge_cards),
    },
    growth: {
      weeklyReports: toCount(growth.weekly_reports ?? growth.weeklyReports),
      favorites: toCount(growth.favorites),
    },
    membership: fromMembership(raw.membership),
  };
};

export const getAdminUsers = async (query: UserListQuery = {}): Promise<UserListResult> => {
  const accountType =
    query.accountType === 'normal' || query.accountType === 'test'
      ? query.accountType
      : undefined;
  const response = await request.get(USERS_BASE, {
    params: {
      page: query.page ?? 1,
      page_size: query.pageSize ?? 20,
      phone: query.phone || undefined,
      nickname: query.nickname || undefined,
      sort: query.sort || 'created_at_desc',
      account_type: accountType,
    },
  });
  const data = unwrap<BackendRecord>(response.data);
  const itemsRaw = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.list)
      ? data.list
      : Array.isArray(data)
        ? data
        : [];
  const pagination = asRecord(data.pagination);
  const list = (itemsRaw as BackendRecord[]).map(fromListItem);
  return {
    list,
    total: Number(pagination.total ?? data.total ?? list.length) || 0,
    page: Number(pagination.page ?? query.page ?? 1) || 1,
    pageSize: Number(pagination.page_size ?? pagination.pageSize ?? query.pageSize ?? 20) || 20,
    totalPages: Number(pagination.total_pages ?? pagination.totalPages ?? 0) || 0,
    classification: fromClassification(data.classification),
  };
};

export const getAdminUser = async (id: string): Promise<AdminUserDetail> => {
  const response = await request.get(`${USERS_BASE}/${id}`);
  return fromDetail(unwrap<BackendRecord>(response.data));
};
