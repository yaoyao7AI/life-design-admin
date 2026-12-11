import type { EventsRevokeState } from '../../api/auth';

export function eventsRevokeCopy(state: EventsRevokeState | null): {
  tone: 'applied' | 'pending' | 'skipped';
  text: string;
} | null {
  if (state === 'applied') {
    return {
      tone: 'applied',
      text: '账号变更已保存，活动服务已确认凭证撤销。',
    };
  }
  if (state === 'pending') {
    return {
      tone: 'pending',
      text: '账号变更已保存。活动服务尚未确认撤销，系统正在重试。',
    };
  }
  if (state === 'skipped') {
    return {
      tone: 'skipped',
      text: '账号状态未发生变化，没有新增撤销任务。',
    };
  }
  return null;
}

export default function EventsRevokeNotice({
  state,
}: {
  state: EventsRevokeState | null;
}) {
  const copy = eventsRevokeCopy(state);
  if (!copy) return null;
  return (
    <div className={`revoke-notice revoke-notice--${copy.tone}`} role="status">
      {copy.text}
    </div>
  );
}
