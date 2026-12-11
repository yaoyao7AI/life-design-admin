import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, FormField, Input, Textarea } from '../../components/ui';
import { ApiClientError } from '../../api/errors';
import {
  createActivity,
  getActivity,
  updateActivity,
  type ActivityInput,
} from '../../api/events/activities';

function toInputValue(value?: string | null): string {
  if (!value) return '';
  const text = String(value).replace(' ', 'T');
  return text.length >= 16 ? text.slice(0, 16) : text;
}

function toApiDateTime(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.replace('T', ' ');
  return normalized.length === 16 ? `${normalized}:00` : normalized;
}

export default function OrganizerActivityFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    getActivity(id)
      .then((activity) => {
        if (cancelled) return;
        setTitle(activity.title || '');
        setStartTime(toInputValue(activity.start_time));
        setEndTime(toInputValue(activity.end_time));
        setLocation(activity.location || '');
        setDescription(activity.description || '');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : '加载活动失败。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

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
    if (!editing) input.status = 'draft';
    setSaving(true);
    setError(null);
    try {
      if (editing && id) await updateActivity(id, input);
      else await createActivity(input);
      navigate('/organizer/activities', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : '保存失败，请稍后重试。');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="events-page">
      <div className="org-page__head">
        <div>
          <h1 className="org-page__title">{editing ? '编辑活动' : '创建活动'}</h1>
          <p className="org-page__desc">活动会归入当前登录账号所属的主办方，无需填写组织编号。</p>
        </div>
      </div>
      <Card>
        {loading ? (
          <p className="org-page__desc">正在加载活动…</p>
        ) : (
          <form className="org-form" onSubmit={handleSubmit}>
            <FormField label="活动名称" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </FormField>
            <FormField label="开始时间">
              <Input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </FormField>
            <FormField label="结束时间">
              <Input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </FormField>
            <FormField label="地点">
              <Input value={location} onChange={(e) => setLocation(e.target.value)} />
            </FormField>
            <FormField label="说明">
              <Textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </FormField>
            {error && <div className="org-notice org-notice--error">{error}</div>}
            <div className="org-filters__actions">
              <Button type="button" variant="ghost" onClick={() => navigate('/organizer/activities')}>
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
