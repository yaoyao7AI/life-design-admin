import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import {
  Badge,
  Button,
  Icon,
  Input,
  Pagination,
  Segmented,
  Select,
  Table,
  type Column,
} from '../../components/ui';
import { getAdminUsers, parseUsersApiError } from '../../api/users';
import type {
  AccountTypeFilter,
  AdminUserListItem,
  UserClassification,
  UserCreatedSort,
} from '../../types/users';
import {
  accountTypeLabel,
  displayName,
  formatCount,
  formatDateTime,
  formatDuration,
  formatPresenceTime,
  formatRegion,
  isTestAccount,
  membershipStatusTone,
  membershipSummary,
  UNKNOWN_REGION,
} from './userFormat';
import '../growth/growth.css';
import './users.css';

const PAGE_SIZE = 20;
const SORT_OPTIONS = [
  { value: 'created_at_desc', label: '注册时间 · 最新' },
  { value: 'created_at_asc', label: '注册时间 · 最早' },
];
const ACCOUNT_TYPE_OPTIONS: Array<{ value: AccountTypeFilter; label: string }> = [
  { value: 'all', label: '全部用户' },
  { value: 'normal', label: '正式用户' },
  { value: 'test', label: '测试账号' },
];

function UserAvatar({ url, name }: { url: string | null; name: string | null }) {
  if (url) return <img className="user-avatar" src={url} alt="" />;
  return (
    <div className="user-avatar user-avatar--fallback" aria-hidden>
      {displayName(name, '用').slice(0, 1)}
    </div>
  );
}

export default function UsersPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [nickname, setNickname] = useState('');
  const [accountType, setAccountType] = useState<AccountTypeFilter>('all');
  const [sort, setSort] = useState<UserCreatedSort>('created_at_desc');
  const [page, setPage] = useState(1);
  const [list, setList] = useState<AdminUserListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [classification, setClassification] = useState<UserClassification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasSearch = phone.trim() !== '' || nickname.trim() !== '';
  const hasFilter = hasSearch || accountType !== 'all';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminUsers({
        page,
        pageSize: PAGE_SIZE,
        phone: phone.trim(),
        nickname: nickname.trim(),
        sort,
        accountType,
      });
      setList(res.list);
      setTotal(res.total);
      if (res.classification) setClassification(res.classification);
    } catch (err) {
      setError(parseUsersApiError(err));
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, phone, nickname, sort, accountType]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openDetail = (item: AdminUserListItem) => {
    navigate(`/users/${item.id}`);
  };

  const columns: Column<AdminUserListItem>[] = [
    {
      key: 'id',
      header: '用户ID',
      width: '88px',
      render: (item) => <span className="metric">{item.id}</span>,
    },
    {
      key: 'user',
      header: '用户',
      render: (item) => (
        <div className="user-cell">
          <UserAvatar url={item.avatar} name={item.nickname} />
          <div>
            <div className="user-cell__name">{displayName(item.nickname)}</div>
            <div className="user-cell__muted">{item.phone || '未绑定手机号'}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'accountType',
      header: '账号类型',
      width: '120px',
      render: (item) => (
        <Badge tone={isTestAccount(item.accountType) ? 'warning' : 'neutral'} dot>
          {accountTypeLabel(item.accountType)}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: '注册时间',
      width: '160px',
      render: (item) => <span className="metric">{formatDateTime(item.createdAt)}</span>,
    },
    {
      key: 'region',
      header: '所在地区',
      width: '180px',
      render: (item) => {
        const region = formatRegion(item.country, item.province, item.city);
        return (
          <span className={region === UNKNOWN_REGION ? 'metric metric--muted' : 'metric'}>
            {region}
          </span>
        );
      },
    },
    {
      key: 'lastLoginAt',
      header: '最近登录',
      width: '150px',
      render: (item) => <span className="metric">{formatPresenceTime(item.lastLoginAt)}</span>,
    },
    {
      key: 'lastActiveAt',
      header: '最近活跃',
      width: '150px',
      render: (item) => <span className="metric">{formatPresenceTime(item.lastActiveAt)}</span>,
    },
    {
      key: 'activeDuration',
      header: '累计活跃',
      width: '120px',
      render: (item) => (
        <span className="metric">
          {formatDuration(item.totalActiveSeconds, item.lastActiveAt)}
        </span>
      ),
    },
    {
      key: 'vision',
      header: '愿景板',
      width: '80px',
      align: 'right',
      render: (item) => <span className="metric">{formatCount(item.counts.visionBoards)}</span>,
    },
    {
      key: 'plans',
      header: '长期计划',
      width: '90px',
      align: 'right',
      render: (item) => <span className="metric">{formatCount(item.counts.longTermPlans)}</span>,
    },
    {
      key: 'activities',
      header: '长期活动',
      width: '90px',
      align: 'right',
      render: (item) => <span className="metric">{formatCount(item.counts.longTermActivities)}</span>,
    },
    {
      key: 'todos',
      header: '待办 / 完成',
      width: '110px',
      align: 'right',
      render: (item) => (
        <span className="metric">
          {formatCount(item.counts.todosTotal)} / {formatCount(item.counts.todosCompleted)}
        </span>
      ),
    },
    {
      key: 'cards',
      header: '知识卡片',
      width: '90px',
      align: 'right',
      render: (item) => <span className="metric">{formatCount(item.counts.knowledgeCards)}</span>,
    },
    {
      key: 'membership',
      header: '会员',
      width: '140px',
      render: (item) =>
        item.membership ? (
          <Badge tone={membershipStatusTone(item.membership)} dot>
            {membershipSummary(item.membership)}
          </Badge>
        ) : (
          <span className="metric metric--muted">—</span>
        ),
    },
    {
      key: 'actions',
      header: '操作',
      width: '100px',
      align: 'right',
      render: (item) => (
        <div className="row-actions">
          <Button
            size="sm"
            variant="ghost"
            onClick={(event) => {
              event.stopPropagation();
              openDetail(item);
            }}
          >
            <Icon name="eye" size={14} />
            查看详情
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="用户管理"
        description="查看 C 端用户资料与使用数据。列表手机号已脱敏。"
      />

      <section className="user-summary" aria-label="用户数量统计">
        <div className="user-stat">
          <div className="user-stat__label">用户总数</div>
          <div className="user-stat__value">{formatCount(classification?.all)}</div>
        </div>
        <div className="user-stat">
          <div className="user-stat__label">正式用户</div>
          <div className="user-stat__value">{formatCount(classification?.normal)}</div>
        </div>
        <div className="user-stat">
          <div className="user-stat__label">测试账号</div>
          <div className="user-stat__value">{formatCount(classification?.test)}</div>
        </div>
      </section>

      <div className="filter-bar">
        <div className="filter-bar__type">
          <Segmented
            options={ACCOUNT_TYPE_OPTIONS}
            value={accountType}
            onChange={(value) => {
              setAccountType(value);
              setPage(1);
            }}
          />
        </div>
        <div className="filter-bar__search">
          <Input
            icon="search"
            placeholder="搜索手机号"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="filter-bar__search">
          <Input
            icon="search"
            placeholder="搜索昵称"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          className="filter-bar__select"
          options={SORT_OPTIONS}
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as UserCreatedSort);
            setPage(1);
          }}
        />
        <Button
          variant="ghost"
          disabled={!hasFilter}
          onClick={() => {
            setPhone('');
            setNickname('');
            setAccountType('all');
            setPage(1);
          }}
        >
          重置
        </Button>
      </div>

      <div className="ui-card user-table-card">
        {error && (
          <div className="topic-error" style={{ padding: 'var(--space-4)' }}>
            <span>{error}</span>
            <Button size="sm" variant="ghost" onClick={() => void load()}>
              重试
            </Button>
          </div>
        )}
        <Table
          columns={columns}
          data={list}
          loading={loading}
          rowKey={(item) => item.id}
          onRowClick={openDetail}
          empty={hasFilter ? '没有符合条件的用户' : '暂无用户'}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      </div>
    </>
  );
}
