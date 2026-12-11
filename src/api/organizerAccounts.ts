import request from './request';
import { ApiClientError, toApiClientError } from './errors';
import type { EventsRevokeState } from './auth';

export interface OrganizerAccount {
  id: number;
  username: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: string;
  status: string;
  organizationId: number | null;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string | null;
}

export interface OrganizerAccountQuery {
  page?: number;
  pageSize?: number;
  status?: string;
  keyword?: string;
  organizationId?: number;
}

export interface OrganizerAccountPage {
  items: OrganizerAccount[];
  page: number;
  pageSize: number;
  total: number;
}

export interface OrganizerAccountWriteResult {
  account: OrganizerAccount;
  eventsRevoke: EventsRevokeState | null;
  initialPassword?: string;
}

const API_BASE = '/api/admin/organizer-accounts';

function normalizeAccount(raw: Record<string, unknown>): OrganizerAccount {
  const organizationId = raw.organizationId == null ? null : Number(raw.organizationId);
  return {
    id: Number(raw.id),
    username: String(raw.username ?? ''),
    name: String(raw.name ?? ''),
    phone: (raw.phone as string | null) ?? null,
    email: (raw.email as string | null) ?? null,
    role: String(raw.role ?? 'organizer'),
    status: String(raw.status ?? ''),
    organizationId: Number.isInteger(organizationId) ? organizationId : null,
    mustChangePassword: Boolean(raw.mustChangePassword),
    lastLoginAt: (raw.lastLoginAt as string | null) ?? null,
    createdAt: (raw.createdAt as string | null) ?? null,
  };
}

function readRevoke(value: unknown): EventsRevokeState | null {
  if (value === 'applied' || value === 'pending' || value === 'skipped') return value;
  return null;
}

async function readData<T>(promise: Promise<{ data: { success?: boolean; message?: string; code?: string; data?: T } }>): Promise<T> {
  try {
    const { data } = await promise;
    if (!data?.success || data.data == null) {
      throw new ApiClientError(data?.message || '操作失败', 400, data?.code);
    }
    return data.data;
  } catch (err) {
    throw toApiClientError(err);
  }
}

export async function listOrganizerAccounts(
  query: OrganizerAccountQuery = {}
): Promise<OrganizerAccountPage> {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  const params: Record<string, unknown> = { page, pageSize };
  if (query.status) params.status = query.status;
  if (query.keyword?.trim()) params.keyword = query.keyword.trim();
  if (query.organizationId) params.organizationId = query.organizationId;
  const data = await readData<{
    items?: Record<string, unknown>[];
    page?: number;
    pageSize?: number;
    total?: number;
  }>(request.get(API_BASE, { params }));
  return {
    items: Array.isArray(data.items) ? data.items.map(normalizeAccount) : [],
    page: Number(data.page) || page,
    pageSize: Number(data.pageSize) || pageSize,
    total: Number(data.total) || 0,
  };
}

export async function createOrganizerAccount(input: {
  organizationId: number;
  username: string;
  name: string;
  phone?: string;
  email?: string;
  password?: string;
}): Promise<OrganizerAccountWriteResult> {
  const data = await readData<{
    account: Record<string, unknown>;
    initialPassword?: string;
  }>(request.post(API_BASE, input));
  return {
    account: normalizeAccount(data.account),
    eventsRevoke: null,
    initialPassword: data.initialPassword,
  };
}

export async function updateOrganizerAccount(
  id: number,
  input: { name?: string; phone?: string; email?: string }
): Promise<OrganizerAccount> {
  const data = await readData<Record<string, unknown>>(request.patch(`${API_BASE}/${id}`, input));
  return normalizeAccount(data);
}

async function postAction(path: string): Promise<OrganizerAccountWriteResult> {
  const data = await readData<{
    account: Record<string, unknown>;
    eventsRevoke?: unknown;
    initialPassword?: string;
  }>(request.post(path, {}));
  return {
    account: normalizeAccount(data.account),
    eventsRevoke: readRevoke(data.eventsRevoke),
    initialPassword: data.initialPassword,
  };
}

export function enableOrganizerAccount(id: number): Promise<OrganizerAccountWriteResult> {
  return postAction(`${API_BASE}/${id}/enable`);
}

export function disableOrganizerAccount(id: number): Promise<OrganizerAccountWriteResult> {
  return postAction(`${API_BASE}/${id}/disable`);
}

export function resetOrganizerPassword(id: number): Promise<OrganizerAccountWriteResult> {
  return postAction(`${API_BASE}/${id}/reset-password`);
}

export async function getOrganizerOrganization(
  id: number
): Promise<{ adminId: number; organizationId: number | null }> {
  const data = await readData<{ adminId?: number; organizationId?: number | null }>(
    request.get(`${API_BASE}/${id}/organization`)
  );
  const organizationId = data.organizationId == null ? null : Number(data.organizationId);
  return {
    adminId: Number(data.adminId),
    organizationId: Number.isInteger(organizationId) ? organizationId : null,
  };
}
