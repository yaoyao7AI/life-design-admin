import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
} from '../../components/ui';
import { getAdminUser, parseUsersApiError } from '../../api/users';
import type { AdminUserDetail } from '../../types/users';
import {
  accountTypeLabel,
  displayName,
  EMPTY_TEXT,
  formatCount,
  formatDateTime,
  formatDuration,
  formatPlaceField,
  formatPresenceTime,
  formatRegion,
  isTestAccount,
  membershipStatusLabel,
  membershipStatusTone,
  membershipTierLabel,
  NO_DATA_TEXT,
} from './userFormat';
import '../growth/growth.css';
import '../growth/editor.css';
import './users.css';

type DetailTab =
  | 'profile'
  | 'vision'
  | 'longTerm'
  | 'todos'
  | 'knowledge'
  | 'growth'
  | 'membership';

const TABS: Array<{ key: DetailTab; label: string }> = [
  { key: 'profile', label: '基本资料' },
  { key: 'vision', label: '愿景管理' },
  { key: 'longTerm', label: '长期主义' },
  { key: 'todos', label: '关键行动' },
  { key: 'knowledge', label: '知识库' },
  { key: 'growth', label: '成长记录' },
  { key: 'membership', label: '会员信息' },
];

function UserAvatar({ url, name }: { url: string | null; name: string | null }) {
  if (url) return <img className="user-avatar user-avatar--lg" src={url} alt="" />;
  return (
    <div className="user-avatar user-avatar--lg user-avatar--fallback" aria-hidden>
      {displayName(name, '用').slice(0, 1)}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="user-stat">
      <div className="user-stat__label">{label}</div>
      <div className="user-stat__value">{formatCount(value)}</div>
    </div>
  );
}

function Kv({ label, value }: { label: string; value: string }) {
  const muted = value === EMPTY_TEXT || value === NO_DATA_TEXT || value === '未知';
  return (
    <>
      <div className="user-kv__label">{label}</div>
      <div className={`user-kv__value${muted ? ' user-kv__value--muted' : ''}`}>{value}</div>
    </>
  );
}

function ActivityField({ label, value }: { label: string; value: string }) {
  const muted = value === NO_DATA_TEXT || value === '未知';
  return (
    <div className="user-activity-field">
      <div className="user-activity-field__label">{label}</div>
      <div className={`user-activity-field__value${muted ? ' user-activity-field__value--muted' : ''}`}>
        {value}
      </div>
    </div>
  );
}

function ActivityMetric({ label, value }: { label: string; value: string }) {
  const muted = value === NO_DATA_TEXT;
  return (
    <div className="user-activity-metric">
      <div className="user-activity-metric__label">{label}</div>
      <div className={`user-activity-metric__value${muted ? ' user-activity-metric__value--muted' : ''}`}>
        {value}
      </div>
    </div>
  );
}

export default function UserDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [tab, setTab] = useState<DetailTab>('profile');
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const data = await getAdminUser(id);
        if (!alive) return;
        setDetail(data);
      } catch (err) {
        if (!alive) return;
        const message = parseUsersApiError(err);
        if (message.includes('不存在') || /404/.test(message)) {
          setNotFound(true);
        } else {
          setError(message);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  if (notFound) {
    return (
      <EmptyState
        icon="inbox"
        title="用户不存在"
        description="该用户可能已被删除，或 ID 无效。"
        action={
          <Button variant="secondary" onClick={() => navigate('/users')}>
            返回用户列表
          </Button>
        }
      />
    );
  }

  if (loading) {
    return <div className="topic-error">加载中…</div>;
  }

  if (error || !detail) {
    return (
      <EmptyState
        icon="inbox"
        title="用户详情加载失败"
        description={error || '请稍后重试。'}
        action={
          <Button variant="secondary" onClick={() => navigate('/users')}>
            返回用户列表
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="editor-toolbar">
        <Button variant="ghost" onClick={() => navigate('/users')}>
          ← 返回
        </Button>
        <div className="editor-toolbar__title">用户详情</div>
      </div>

      {isTestAccount(detail.accountType) && (
        <div className="user-test-banner" role="status">
          测试账号 · 请勿将其视为正式用户
        </div>
      )}

      <section className="user-detail-hero">
        <UserAvatar url={detail.avatar} name={detail.nickname} />
        <div className="user-detail-hero__meta">
          <div className="user-detail-hero__name-row">
            <div className="user-detail-hero__name">{displayName(detail.nickname)}</div>
            <Badge tone={isTestAccount(detail.accountType) ? 'warning' : 'neutral'} dot>
              {accountTypeLabel(detail.accountType)}
            </Badge>
          </div>
          <div className="user-detail-hero__sub">
            ID {detail.id}
            {detail.phone ? ` · ${detail.phone}` : ' · 未绑定手机号'}
          </div>
        </div>
      </section>

      <section className="user-activity-card">
        <div className="user-activity-card__title">用户详情 · 活跃情况</div>
        <div className="user-activity-card__row">
          <ActivityField
            label="所在地区"
            value={formatRegion(detail.country, detail.province, detail.city)}
          />
          <ActivityField label="最近登录" value={formatPresenceTime(detail.lastLoginAt)} />
        </div>
        <div className="user-activity-card__row">
          <ActivityField label="最近活跃" value={formatPresenceTime(detail.lastActiveAt)} />
        </div>
        <div className="user-activity-card__metrics">
          <ActivityMetric
            label="累计活跃"
            value={formatDuration(detail.totalActiveSeconds, detail.lastActiveAt)}
          />
          <ActivityMetric
            label="近7天"
            value={formatDuration(detail.activeSeconds7d, detail.lastActiveAt)}
          />
          <ActivityMetric
            label="近30天"
            value={formatDuration(detail.activeSeconds30d, detail.lastActiveAt)}
          />
        </div>
      </section>

      <div className="user-tabs" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`user-tab ${tab === item.key ? 'user-tab--active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <Card>
          <CardHeader title="基本资料" description="详情接口按管理员权限返回手机号" />
          <CardBody>
            <div className="user-kv">
              <Kv label="用户ID" value={detail.id} />
              <Kv label="账号类型" value={accountTypeLabel(detail.accountType)} />
              <Kv label="手机号" value={detail.phone || EMPTY_TEXT} />
              <Kv label="昵称" value={displayName(detail.nickname)} />
              <Kv label="头像" value={detail.avatar ? '已设置' : '未设置'} />
              <Kv label="国家" value={formatPlaceField(detail.country)} />
              <Kv label="省份" value={formatPlaceField(detail.province)} />
              <Kv label="城市" value={formatPlaceField(detail.city)} />
              <Kv label="地区更新时间" value={formatPresenceTime(detail.locationUpdatedAt)} />
              <Kv label="注册时间" value={formatDateTime(detail.createdAt, NO_DATA_TEXT)} />
            </div>
            {detail.avatar && (
              <img
                className="user-avatar user-avatar--lg"
                src={detail.avatar}
                alt="用户头像"
                style={{ marginTop: 20 }}
              />
            )}
          </CardBody>
        </Card>
      )}

      {tab === 'vision' && (
        <Card>
          <CardHeader title="愿景管理" />
          <CardBody>
            <div className="user-stat-grid">
              <Stat label="愿景板数量" value={detail.vision.boards} />
              <Stat label="愿景元素数量" value={detail.vision.elements} />
            </div>
            <p className="user-empty-hint">
              {detail.vision.boards
                ? '详情接口仅返回愿景数量，未返回愿景板内容。'
                : '暂无愿景板内容'}
            </p>
          </CardBody>
        </Card>
      )}

      {tab === 'longTerm' && (
        <Card>
          <CardHeader title="长期主义" />
          <CardBody>
            <div className="user-stat-grid">
              <Stat label="长期计划数量" value={detail.longTerm.plans} />
              <Stat label="长期活动数量" value={detail.longTerm.activities} />
            </div>
            <p className="user-empty-hint">
              {detail.longTerm.plans
                ? '详情接口仅返回计划与活动数量，未返回关联计划明细。'
                : '暂无关联计划信息'}
            </p>
          </CardBody>
        </Card>
      )}

      {tab === 'todos' && (
        <Card>
          <CardHeader title="关键行动" />
          <CardBody>
            <div className="user-stat-grid">
              <Stat label="待办总数" value={detail.todos.total} />
              <Stat label="已完成" value={detail.todos.completed} />
              <Stat label="未完成" value={detail.todos.open} />
            </div>
          </CardBody>
        </Card>
      )}

      {tab === 'knowledge' && (
        <Card>
          <CardHeader title="知识库" />
          <CardBody>
            <div className="user-stat-grid">
              <Stat label="知识来源数量" value={detail.knowledge.sources} />
              <Stat label="知识卡片数量" value={detail.knowledge.cards} />
            </div>
          </CardBody>
        </Card>
      )}

      {tab === 'growth' && (
        <Card>
          <CardHeader title="成长记录" />
          <CardBody>
            <div className="user-stat-grid">
              <Stat label="周报数量" value={detail.growth.weeklyReports} />
              <Stat label="收藏数量" value={detail.growth.favorites} />
            </div>
          </CardBody>
        </Card>
      )}

      {tab === 'membership' && (
        <Card>
          <CardHeader title="会员信息" />
          <CardBody>
            {detail.membership ? (
              <div className="user-kv">
                <div className="user-kv__label">会员等级</div>
                <div className="user-kv__value">{membershipTierLabel(detail.membership.tier)}</div>
                <div className="user-kv__label">会员状态</div>
                <div className="user-kv__value">
                  <Badge tone={membershipStatusTone(detail.membership)} dot>
                    {membershipStatusLabel(detail.membership.status)}
                  </Badge>
                </div>
                <Kv label="开始时间" value={formatDateTime(detail.membership.startAt)} />
                <Kv label="到期时间" value={formatDateTime(detail.membership.endAt)} />
              </div>
            ) : (
              <EmptyState
                icon="crown"
                title="暂无会员记录"
                description="该用户还没有会员信息。"
              />
            )}
          </CardBody>
        </Card>
      )}
    </>
  );
}
