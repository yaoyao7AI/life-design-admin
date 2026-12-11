import { useCallback, useEffect, useState, type FormEvent } from 'react';
import PageHeader from '../../components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  FormField,
  Icon,
  Input,
  Pagination,
  Select,
  Table,
  type Column,
} from '../../components/ui';
import { ApiClientError } from '../../api/errors';
import { PERMISSIONS } from '../../auth/permissions';
import { useAuth } from '../../auth/useAuth';
import { exchangeEventsSession } from '../../events-auth/eventsTokenStore';
import { getOrganizations, type Organization } from '../../api/events/organizations';
import {
  createOrganizerAccount,
  disableOrganizerAccount,
  enableOrganizerAccount,
  listOrganizerAccounts,
  resetOrganizerPassword,
  getOrganizerOrganization,
  updateOrganizerAccount,
  type OrganizerAccount,
} from '../../api/organizerAccounts';
import EventsRevokeNotice from '../../components/auth/EventsRevokeNotice';
import type { EventsRevokeState } from '../../api/auth';
import '../../components/auth/revoke.css';
import '../events/events.css';

const PAGE_SIZE = 20;

function formatWhen(value?: string | null): string {
  if (!value) return '-';
  return String(value).slice(0, 16).replace('T', ' ');
}

export default function OrganizerAccountsPage() {
  const { hasPermission } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ keyword: '', status: '' });
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<OrganizerAccount[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revoke, setRevoke] = useState<EventsRevokeState | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<OrganizerAccount | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listOrganizerAccounts({
        page,
        pageSize: PAGE_SIZE,
        keyword: applied.keyword || undefined,
        status: applied.status || undefined,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : '加载主办方账号失败。');
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [applied.keyword, applied.status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!hasPermission(PERMISSIONS.EVENTS_ACCESS)) return;
    let cancelled = false;
    exchangeEventsSession()
      .then(() => getOrganizations({ page: 1, pageSize: 100, status: 'approved' }))
      .then((result) => {
        if (!cancelled) setOrgs(result.list);
      })
      .catch(() => {
        if (!cancelled) setOrgs([]);
      });
    return () => {
      cancelled = true;
    };
  }, [hasPermission]);

  async function runStatus(account: OrganizerAccount, action: 'enable' | 'disable' | 'reset') {
    const label = action === 'enable' ? '启用' : action === 'disable' ? '停用' : '重置密码';
    if (!window.confirm(`确认${label}账号 ${account.username} 吗？`)) return;
    setError(null);
    setRevoke(null);
    setSecret(null);
    try {
      const result =
        action === 'enable'
          ? await enableOrganizerAccount(account.id)
          : action === 'disable'
            ? await disableOrganizerAccount(account.id)
            : await resetOrganizerPassword(account.id);
      setRevoke(result.eventsRevoke);
      setSecret(result.initialPassword ?? null);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : `${label}失败。`);
    }
  }

  const columns: Column<OrganizerAccount>[] = [
    { key: 'username', header: '账号', render: (row) => row.username },
    { key: 'name', header: '姓名', render: (row) => row.name || '-' },
    {
      key: 'organizationId',
      header: '组织编号',
      render: (row) => (row.organizationId == null ? '-' : String(row.organizationId)),
    },
    { key: 'phone', header: '手机号', render: (row) => row.phone || '-' },
    {
      key: 'status',
      header: '状态',
      render: (row) => (
        <Badge tone={row.status === 'active' ? 'success' : 'danger'}>
          {row.status === 'active' ? '启用' : '停用'}
        </Badge>
      ),
    },
    {
      key: 'mustChangePassword',
      header: '待改密',
      render: (row) => (row.mustChangePassword ? '是' : '否'),
    },
    {
      key: 'lastLoginAt',
      header: '最近登录',
      render: (row) => formatWhen(row.lastLoginAt),
    },
    {
      key: 'actions',
      header: '操作',
      align: 'right',
      width: '280px',
      render: (row) => (
        <div className="org-row-actions">
          <Button size="sm" variant="ghost" onClick={() => setEditing(row)}>
            编辑
          </Button>
          {row.status === 'active' ? (
            <Button size="sm" variant="ghost" onClick={() => void runStatus(row, 'disable')}>
              停用
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => void runStatus(row, 'enable')}>
              启用
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => void runStatus(row, 'reset')}>
            重置密码
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="主办方账号"
        description="为已认证主办方开通登录账号。组织归属由这里指定，主办方自己不能改。"
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Icon name="plus" size={16} />
            开通账号
          </Button>
        }
      />
      <EventsRevokeNotice state={revoke} />
      {secret && (
        <div className="revoke-notice revoke-notice--pending" role="status">
          临时密码只显示这一次：{secret}
        </div>
      )}
      {error && <div className="org-notice org-notice--error">{error}</div>}
      <Card>
        <form
          className="org-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setApplied({ keyword: keyword.trim(), status });
            setPage(1);
          }}
        >
          <div className="org-filters__field org-filters__field--keyword">
            <Input
              icon="search"
              placeholder="搜索账号或姓名"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <div className="org-filters__field org-filters__field--status">
            <Select
              options={[
                { value: '', label: '全部状态' },
                { value: 'active', label: '启用' },
                { value: 'disabled', label: '停用' },
              ]}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" disabled={loading}>
            查询
          </Button>
        </form>
        <Table
          columns={columns}
          data={items}
          loading={loading}
          rowKey={(row) => String(row.id)}
          empty="暂无主办方账号"
        />
        {total > 0 && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
        )}
      </Card>
      {creating && (
        <AccountCreateModal
          organizations={orgs}
          onClose={() => setCreating(false)}
          onCreated={(password) => {
            setCreating(false);
            setSecret(password);
            setRevoke(null);
            void load();
          }}
        />
      )}
      {editing && (
        <AccountEditModal
          account={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
    </div>
  );
}

function AccountCreateModal({
  organizations,
  onClose,
  onCreated,
}: {
  organizations: Organization[];
  onClose: () => void;
  onCreated: (initialPassword: string | null) => void;
}) {
  const [organizationId, setOrganizationId] = useState(
    organizations[0] ? String(organizations[0].id) : ''
  );
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!organizationId && organizations[0]) {
      setOrganizationId(String(organizations[0].id));
    }
  }, [organizationId, organizations]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const orgId = Number(organizationId);
    if (!Number.isInteger(orgId) || orgId <= 0) {
      setError('请选择已认证的主办方。');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await createOrganizerAccount({
        organizationId: orgId,
        username: username.trim(),
        name: name.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        ...(password.trim() ? { password: password.trim() } : {}),
      });
      onCreated(result.initialPassword ?? null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : '开通失败。');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="org-modal">
      <div className="org-modal__backdrop" onClick={() => !saving && onClose()} />
      <div className="org-modal__panel" role="dialog" aria-modal="true" aria-label="开通主办方账号">
        <form onSubmit={handleSubmit}>
          <div className="org-modal__header">
            <h2 className="org-modal__title">开通主办方账号</h2>
          </div>
          <div className="org-modal__body">
            <FormField label="主办方" required>
              {organizations.length > 0 ? (
                <Select
                  options={organizations.map((org) => ({
                    value: String(org.id),
                    label: `${org.name}（#${org.id}）`,
                  }))}
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                />
              ) : (
                <Input
                  inputMode="numeric"
                  placeholder="主办方编号"
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                />
              )}
            </FormField>
            <FormField label="登录账号" required>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} />
            </FormField>
            <FormField label="姓名" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <FormField label="手机号">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </FormField>
            <FormField label="邮箱">
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            <FormField label="初始密码">
              <Input
                type="text"
                placeholder="留空则由系统生成"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </FormField>
            {error && <div className="org-modal__error">{error}</div>}
          </div>
          <div className="org-modal__footer">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
              取消
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? '提交中…' : '开通'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AccountEditModal({
  account,
  onClose,
  onSaved,
}: {
  account: OrganizerAccount;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(account.name);
  const [phone, setPhone] = useState(account.phone || '');
  const [email, setEmail] = useState(account.email || '');
  const [organizationId, setOrganizationId] = useState<number | null>(account.organizationId);

  useEffect(() => {
    let cancelled = false;
    getOrganizerOrganization(account.id)
      .then((result) => {
        if (!cancelled) setOrganizationId(result.organizationId);
      })
      .catch(() => {
        if (!cancelled) setOrganizationId(account.organizationId);
      });
    return () => {
      cancelled = true;
    };
  }, [account.id, account.organizationId]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateOrganizerAccount(account.id, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : '保存失败。');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="org-modal">
      <div className="org-modal__backdrop" onClick={() => !saving && onClose()} />
      <div className="org-modal__panel" role="dialog" aria-modal="true" aria-label="编辑主办方账号">
        <form onSubmit={handleSubmit}>
          <div className="org-modal__header">
            <h2 className="org-modal__title">编辑 {account.username}</h2>
          </div>
          <div className="org-modal__body">
            <FormField label="所属组织">
              <Input value={organizationId == null ? '' : String(organizationId)} readOnly />
            </FormField>
            <FormField label="姓名" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <FormField label="手机号">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </FormField>
            <FormField label="邮箱">
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            {error && <div className="org-modal__error">{error}</div>}
          </div>
          <div className="org-modal__footer">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
              取消
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? '保存中…' : '保存'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
