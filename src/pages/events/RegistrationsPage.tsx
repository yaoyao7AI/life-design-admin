import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Select, Table, type Column } from '../../components/ui';
import { ApiClientError } from '../../api/errors';
import { getActivities, type Activity } from '../../api/events/activities';
import {
  getActivityRegistrations,
  type ActivityRegistration,
} from '../../api/events/registrations';
import { useEventsAuth } from '../../events-auth/useEventsAuth';
import { EVENTS_PERMISSIONS } from '../../events-auth/types';
import { formatEventWhen } from './activityFormat';

export default function RegistrationsPage() {
  const navigate = useNavigate();
  const { hasEventsPermission } = useEventsAuth();
  const canRead = hasEventsPermission(EVENTS_PERMISSIONS.REGISTRATIONS_READ);
  const [rows, setRows] = useState<ActivityRegistration[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityId, setActivityId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([getActivityRegistrations(), getActivities({ page: 1, pageSize: 100 })])
      .then(([registrations, activityPage]) => {
        if (cancelled) return;
        setRows(registrations);
        setActivities(activityPage.list);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : '加载报名记录失败。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canRead]);

  const titles = useMemo(() => {
    const map = new Map<string, string>();
    activities.forEach((item) => map.set(String(item.id), item.title || `活动 ${item.id}`));
    return map;
  }, [activities]);

  const visible = activityId
    ? rows.filter((row) => String(row.activity_id ?? '') === activityId)
    : rows;

  const columns: Column<ActivityRegistration>[] = [
    {
      key: 'activity',
      header: '活动',
      render: (row) => titles.get(String(row.activity_id ?? '')) || row.activity_id || '-',
    },
    { key: 'user_name', header: '报名人', render: (row) => row.user_name || '-' },
    { key: 'user_phone', header: '手机号', render: (row) => row.user_phone || '-' },
    { key: 'created_at', header: '报名时间', render: (row) => formatEventWhen(row.created_at) },
    {
      key: 'action',
      header: '操作',
      align: 'right',
      render: (row) => (
        <Button size="sm" variant="ghost" onClick={() => navigate(`/events/registrations/${row.id}`)}>
          详情
        </Button>
      ),
    },
  ];

  if (!canRead) {
    return (
      <div className="events-page">
        <h1 className="org-page__title">报名管理</h1>
        <p className="org-page__desc">当前账号没有查看报名的权限。</p>
      </div>
    );
  }

  return (
    <div className="events-page">
      <div className="org-page__head">
        <div>
          <h1 className="org-page__title">报名管理</h1>
          <p className="org-page__desc">总部查看全部活动下的报名，可按活动筛选。</p>
        </div>
      </div>
      <Card className="org-card">
        <div className="org-filters">
          <div className="org-filters__field org-filters__field--status">
            <Select
              options={[
                { value: '', label: '全部活动' },
                ...activities.map((item) => ({
                  value: String(item.id),
                  label: item.title || `活动 ${item.id}`,
                })),
              ]}
              value={activityId}
              onChange={(e) => setActivityId(e.target.value)}
            />
          </div>
        </div>
        {error && <div className="org-notice org-notice--error">{error}</div>}
        <Table
          columns={columns}
          data={visible}
          loading={loading}
          rowKey={(row) => String(row.id)}
          empty="暂无报名记录"
        />
      </Card>
    </div>
  );
}
