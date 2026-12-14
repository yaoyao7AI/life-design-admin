import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card } from '../../components/ui';
import { ApiClientError } from '../../api/errors';
import { getActivity } from '../../api/events/activities';
import { getActivityRegistration, type ActivityRegistration } from '../../api/events/registrations';
import { formatEventWhen } from './activityFormat';

interface RegistrationDetailPageProps {
  backTo: string;
  activityHref?: (activityId: string) => string;
}

export default function RegistrationDetailPage({
  backTo,
  activityHref,
}: RegistrationDetailPageProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [row, setRow] = useState<ActivityRegistration | null>(null);
  const [activityTitle, setActivityTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    getActivityRegistration(id)
      .then(async (registration) => {
        if (cancelled) return;
        setRow(registration);
        if (registration.activity_id == null) return;
        try {
          const activity = await getActivity(registration.activity_id);
          if (!cancelled) setActivityTitle(activity.title || '');
        } catch {
          if (!cancelled) setActivityTitle('');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : '加载报名详情失败。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const activityId = row?.activity_id == null ? '' : String(row.activity_id);
  const activityLabel = activityTitle || (activityId ? `活动 ${activityId}` : '-');

  return (
    <div className="events-page">
      <div className="org-page__head">
        <div>
          <h1 className="org-page__title">报名详情</h1>
          <p className="org-page__desc">展示报名人，以及这条报名所属的活动。</p>
        </div>
        <Button variant="ghost" onClick={() => navigate(backTo)}>
          返回列表
        </Button>
      </div>
      {error && <div className="org-notice org-notice--error">{error}</div>}
      {loading ? (
        <p className="org-page__desc">正在加载报名…</p>
      ) : row ? (
        <Card className="org-card">
          <div className="org-form">
            <p>报名人：{row.user_name || '-'}</p>
            <p>手机号：{row.user_phone || '-'}</p>
            <p>报名时间：{formatEventWhen(row.created_at)}</p>
            <p>
              活动：
              {activityHref && activityId ? (
                <Button variant="ghost" size="sm" onClick={() => navigate(activityHref(activityId))}>
                  {activityLabel}
                </Button>
              ) : (
                activityLabel
              )}
            </p>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
