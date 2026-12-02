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
  displayName,
  EMPTY_TEXT,
  formatCount,
  formatDateTime,
  membershipStatusLabel,
  membershipStatusTone,
  membershipTierLabel,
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
  return (
    <>
      <div className="user-kv__label">{label}</div>
      <div className="user-kv__value">{value}</div>
    </>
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

      <section className="user-detail-hero">
        <UserAvatar url={detail.avatar} name={detail.nickname} />
        <div className="user-detail-hero__meta">
          <div className="user-detail-hero__name">{displayName(detail.nickname)}</div>
          <div className="user-detail-hero__sub">
            ID {detail.id}
            {detail.phone ? ` · ${detail.phone}` : ' · 未绑定手机号'}
          </div>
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
              <Kv label="手机号" value={detail.phone || EMPTY_TEXT} />
              <Kv label="昵称" value={displayName(detail.nickname)} />
              <Kv label="头像" value={detail.avatar ? '已设置' : '未设置'} />
              <Kv label="注册时间" value={formatDateTime(detail.createdAt)} />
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
