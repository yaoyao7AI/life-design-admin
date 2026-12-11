import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input, Pagination, Select, Table, type Column } from '../../components/ui';
import { ApiClientError } from '../../api/errors';
import {
  getActivities,
  updateActivity,
  type Activity,
} from '../../api/events/activities';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'draft', label: '草稿' },
  { value: 'published', label: '已发布' },
  { value: 'ended', label: '已结束' },
];

function statusLabel(status: string): string {
  if (status === 'draft') return '草稿';
  if (status === 'published') return '已发布';
  if (status === 'ended') return '已结束';
  return status || '-';
}

function statusTone(status: string): 'neutral' | 'success' | 'warning' {
  if (status === 'published') return 'success';
  if (status === 'draft') return 'warning';
  return 'neutral';
}

function formatWhen(value?: string | null): string {
  if (!value) return '-';
  return String(value).slice(0, 16).replace('T', ' ');
}

export default function OrganizerActivitiesPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ keyword: '', status: '' });
  const [page, setPage] = useState(1);
  const [list, setList] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getActivities({
        page,
        pageSize: PAGE_SIZE,
        keyword: applied.keyword || undefined,
        status: applied.status || undefined,
      });
      setList(result.list);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : '加载活动失败，请稍后重试。');
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [applied.keyword, applied.status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(activity: Activity, next: 'published' | 'ended') {
    const verb = next === 'published' ? '发布' : '结束';
    if (!window.confirm(`确认${verb}「${activity.title || '该活动'}」吗？`)) return;
    setBusyId(String(activity.id));
    setNotice(null);
    setError(null);
    try {
      await updateActivity(activity.id, { status: next });
      setNotice(next === 'published' ? '活动已发布。' : '活动已结束。');
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : `${verb}失败，请稍后重试。`);
    } finally {
      setBusyId(null);
    }
  }

  const columns: Column<Activity>[] = [
    {
      key: 'title',
      header: '活动名称',
      render: (row) => row.title || '-',
    },
    {
      key: 'status',
      header: '状态',
      width: '100px',
      render: (row) => <Badge tone={statusTone(row.status)}>{statusLabel(row.status)}</Badge>,
    },
    {
      key: 'when',
      header: '时间',
      render: (row) => `${formatWhen(row.start_time)} 至 ${formatWhen(row.end_time)}`,
    },
    {
      key: 'location',
      header: '地点',
      render: (row) => row.location || '-',
    },
    {
      key: 'actions',
      header: '操作',
      width: '220px',
      align: 'right',
      render: (row) => (
        <div className="org-row-actions">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => navigate(`/organizer/activities/${row.id}/edit`)}
          >
            编辑
          </Button>
          {row.status === 'draft' && (
            <Button
              size="sm"
              variant="primary"
              disabled={busyId === String(row.id)}
              onClick={() => void changeStatus(row, 'published')}
            >
              发布
            </Button>
          )}
          {row.status === 'published' && (
            <Button
              size="sm"
              variant="secondary"
              disabled={busyId === String(row.id)}
              onClick={() => void changeStatus(row, 'ended')}
            >
              结束
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="events-page">
      <div className="org-page__head">
        <div>
          <h1 className="org-page__title">我的活动</h1>
          <p className="org-page__desc">只显示当前主办方组织下的活动。</p>
        </div>
        <Button variant="primary" onClick={() => navigate('/organizer/activities/new')}>
          创建活动
        </Button>
      </div>
      <Card className="org-card">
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
              placeholder="搜索活动名称"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <div className="org-filters__field org-filters__field--status">
            <Select
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
          </div>
          <div className="org-filters__actions">
            <Button type="submit" variant="primary" disabled={loading}>
              查询
            </Button>
          </div>
        </form>
        {notice && <div className="org-notice org-notice--ok">{notice}</div>}
        {error && <div className="org-notice org-notice--error">{error}</div>}
        <Table
          columns={columns}
          data={list}
          loading={loading}
          rowKey={(row) => String(row.id)}
          empty="暂无活动"
        />
        {total > 0 && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
        )}
      </Card>
    </div>
  );
}
