import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, FormField, Input, Select, Textarea } from '../../components/ui';
import { ApiClientError } from '../../api/errors';
import {
  createHeadquartersActivity,
  getActivity,
  updateActivity,
  type ActivityInput,
} from '../../api/events/activities';
import { getOrganizations, type Organization } from '../../api/events/organizations';
import { useEventsAuth } from '../../events-auth/useEventsAuth';
import { EVENTS_PERMISSIONS } from '../../events-auth/types';
import { toApiDateTime, toDateTimeInput } from './activityFormat';

export default function ActivityFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { hasEventsPermission } = useEventsAuth();
  const canWrite = hasEventsPermission(EVENTS_PERMISSIONS.ACTIVITIES_WRITE);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState('');
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canWrite) return;
    let cancelled = false;
    setLoading(true);
    const orgs = getOrganizations({ page: 1, pageSize: 100 });
    const activity = id ? getActivity(id) : Promise.resolve(null);
    Promise.all([orgs, activity])
      .then(([orgPage, current]) => {
        if (cancelled) return;
        setOrganizations(orgPage.list);
        if (current) {
          setOrganizationId(current.organization_id == null ? '' : String(current.organization_id));
          setTitle(current.title || '');
          setStartTime(toDateTimeInput(current.start_time));
          setEndTime(toDateTimeInput(current.end_time));
          setLocation(current.location || '');
          setDescription(current.description || '');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : '加载活动表单失败。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, canWrite]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const name = title.trim();
    if (!name) {
      setError('请填写活动名称。');
      return;
    }
    const input: ActivityInput = {
      title: name,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      start_time: toApiDateTime(startTime),
      end_time: toApiDateTime(endTime),
    };
    setSaving(true);
    setError(null);
    try {
      if (editing && id) {
        await updateActivity(id, input);
        navigate(`/events/activities/${id}`, { replace: true });
      } else {
        const orgId = Number(organizationId);
        if (!Number.isFinite(orgId) || orgId <= 0) {
          setError('请选择主办方。');
          setSaving(false);
          return;
        }
        const created = await createHeadquartersActivity({
          ...input,
          status: 'draft',
          organization_id: orgId,
        });
        navigate(`/events/activities/${created.id}`, { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : '保存失败，请稍后重试。');
    } finally {
      setSaving(false);
    }
  }

  const selectableOrganizations = organizations.filter((org) => org.status === 'approved');
  const orgLabel =
    organizations.find((org) => String(org.id) === organizationId)?.name ||
    (organizationId ? `#${organizationId}` : '-');

  if (!canWrite) {
    return (
      <div className="events-page">
        <h1 className="org-page__title">{editing ? '编辑活动' : '创建活动'}</h1>
        <p className="org-page__desc">当前账号没有编辑活动的权限。</p>
      </div>
    );
  }

  return (
    <div className="events-page">
      <div className="org-page__head">
        <div>
          <h1 className="org-page__title">{editing ? '编辑活动' : '创建活动'}</h1>
          <p className="org-page__desc">总部创建活动时选择所属主办方。编辑不会改动所属组织。</p>
        </div>
      </div>
      <Card>
        {loading ? (
          <p className="org-page__desc">正在加载活动…</p>
        ) : (
          <form className="org-form" onSubmit={handleSubmit}>
            {editing ? (
              <FormField label="主办方">
                <Input value={orgLabel} readOnly />
              </FormField>
            ) : (
              <FormField label="主办方" required>
                <Select
                  placeholder="请选择主办方"
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                  options={selectableOrganizations.map((org) => ({
                    value: String(org.id),
                    label: `${org.name}（#${org.id}）`,
                  }))}
                />
              </FormField>
            )}
            <FormField label="活动名称" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </FormField>
            <FormField label="开始时间">
              <Input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </FormField>
            <FormField label="结束时间">
              <Input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </FormField>
            <FormField label="地点">
              <Input value={location} onChange={(e) => setLocation(e.target.value)} />
            </FormField>
            <FormField label="说明">
              <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
            {error && <div className="org-notice org-notice--error">{error}</div>}
            <div className="org-filters__actions">
              <Button type="button" variant="ghost" onClick={() => navigate('/events/activities')}>
                取消
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? '保存中…' : '保存'}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
