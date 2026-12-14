import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Card, Table, type Column } from '../../components/ui';
import { ApiClientError } from '../../api/errors';
import { getActivity, updateActivity, type Activity } from '../../api/events/activities';
import {
  getActivityRegistrations,
  type ActivityRegistration,
} from '../../api/events/registrations';
import { getOrganizations } from '../../api/events/organizations';
import { useEventsAuth } from '../../events-auth/useEventsAuth';
import { EVENTS_PERMISSIONS } from '../../events-auth/types';
import { activityStatusLabel, activityStatusTone, formatEventWhen } from './activityFormat';

export default function ActivityDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasEventsPermission } = useEventsAuth();
  const canRead = hasEventsPermission(EVENTS_PERMISSIONS.ACTIVITIES_READ);
  const canWrite = hasEventsPermission(EVENTS_PERMISSIONS.ACTIVITIES_WRITE);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [orgName, setOrgName] = useState('');
  const [registrations, setRegistrations] = useState<ActivityRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !canRead) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([getActivity(id), getActivityRegistrations(), getOrganizations({ page: 1, pageSize: 100 })])
      .then(([current, rows, orgs]) => {
        if (cancelled) return;
        setActivity(current);
        setRegistrations(rows.filter((row) => String(row.activity_id ?? '') === String(current.id)));
        const org = orgs.list.find((item) => String(item.id) === String(current.organization_id ?? ''));
        setOrgName(org?.name || '');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : '加载活动详情失败。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, canRead]);

  async function changeStatus(next: 'published' | 'ended') {
    if (!activity) return;
    const verb = next === 'published' ? '发布' : '结束';
    if (!window.confirm(`确认${verb}「${activity.title || '该活动'}」吗？`)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateActivity(activity.id, { status: next });
      setActivity(updated);
      setNotice(next === 'published' ? '活动已发布。' : '活动已结束。');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : `${verb}失败，请稍后重试。`);
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<ActivityRegistration>[] = [
    { key: 'name', header: '报名人', render: (row) => row.user_name || '-' },
    { key: 'phone', header: '手机号', render: (row) => row.user_phone || '-' },
    { key: 'when', header: '报名时间', render: (row) => formatEventWhen(row.created_at) },
    {
      key: 'action',
      header: '操作',
      align: 'right',
      render: (row) => (
        <Button size="sm" variant="ghost" onClick={() => navigate(`/events/registrations/${row.id}`)}>
          报名详情
        </Button>
      ),
    },
  ];

  if (!canRead) {
    return (
      <div className="events-page">
        <h1 className="org-page__title">活动详情</h1>
        <p className="org-page__desc">当前账号没有查看活动的权限。</p>
      </div>
    );
  }

  return (
    <div className="events-page">
      <div className="org-page__head">
        <div>
          <h1 className="org-page__title">{activity?.title || '活动详情'}</h1>
          <p className="org-page__desc">查看活动资料，以及这场活动下的报名。</p>
        </div>
        <div className="org-filters__actions">
          <Button variant="ghost" onClick={() => navigate('/events/activities')}>
            返回列表
          </Button>
          {canWrite && activity && (
            <Button variant="secondary" onClick={() => navigate(`/events/activities/${activity.id}/edit`)}>
              编辑
            </Button>
          )}
          {canWrite && activity?.status === 'draft' && (
            <Button variant="primary" disabled={busy} onClick={() => void changeStatus('published')}>
              发布
            </Button>
          )}
          {canWrite && activity?.status === 'published' && (
            <Button variant="secondary" disabled={busy} onClick={() => void changeStatus('ended')}>
              结束
            </Button>
          )}
        </div>
      </div>
      {notice && <div className="org-notice org-notice--ok">{notice}</div>}
      {error && <div className="org-notice org-notice--error">{error}</div>}
      {loading ? (
        <p className="org-page__desc">正在加载活动…</p>
      ) : activity ? (
        <>
          <Card className="org-card">
            <div className="org-form">
              <p>状态：<Badge tone={activityStatusTone(activity.status)}>{activityStatusLabel(activity.status)}</Badge></p>
              <p>主办方：{orgName ? `${orgName}（#${activity.organization_id}）` : activity.organization_id ?? '-'}</p>
              <p>时间：{formatEventWhen(activity.start_time)} 至 {formatEventWhen(activity.end_time)}</p>
              <p>地点：{activity.location || '-'}</p>
              <p>说明：{activity.description || '-'}</p>
            </div>
          </Card>
          <Card className="org-card">
            <div className="org-page__head">
              <h2 className="org-page__title">关联报名</h2>
            </div>
            <Table
              columns={columns}
              data={registrations}
              rowKey={(row) => String(row.id)}
              empty="这场活动还没有报名"
            />
          </Card>
        </>
      ) : null}
    </div>
  );
}
