export interface UserCounts {
  visionBoards: number | null;
  visionElements: number | null;
  longTermPlans: number | null;
  longTermActivities: number | null;
  todosTotal: number | null;
  todosCompleted: number | null;
  todosOpen: number | null;
  knowledgeSources: number | null;
  knowledgeCards: number | null;
  weeklyReports: number | null;
  favorites: number | null;
}

export interface UserMembership {
  tier: string | null;
  status: string | null;
  startAt: string | null;
  endAt: string | null;
}

export interface UserPresence {
  country: string | null;
  province: string | null;
  city: string | null;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  totalActiveSeconds: number | null;
  locationUpdatedAt: string | null;
  activeSeconds7d: number | null;
  activeSeconds30d: number | null;
}

export type AccountType = 'normal' | 'test';
export type AccountTypeFilter = 'all' | AccountType;

export interface UserClassification {
  ready: boolean;
  all: number | null;
  normal: number | null;
  test: number | null;
}

export interface AdminUserListItem {
  id: string;
  accountType: AccountType | null;
  phone: string | null;
  nickname: string | null;
  avatar: string | null;
  createdAt: string | null;
  country: string | null;
  province: string | null;
  city: string | null;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  totalActiveSeconds: number | null;
  counts: UserCounts;
  membership: UserMembership | null;
}

export interface AdminUserDetail {
  id: string;
  accountType: AccountType | null;
  phone: string | null;
  nickname: string | null;
  avatar: string | null;
  createdAt: string | null;
  country: string | null;
  province: string | null;
  city: string | null;
  locationUpdatedAt: string | null;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  totalActiveSeconds: number | null;
  activeSeconds7d: number | null;
  activeSeconds30d: number | null;
  vision: {
    boards: number | null;
    elements: number | null;
  };
  longTerm: {
    plans: number | null;
    activities: number | null;
  };
  todos: {
    total: number | null;
    completed: number | null;
    open: number | null;
  };
  knowledge: {
    sources: number | null;
    cards: number | null;
  };
  growth: {
    weeklyReports: number | null;
    favorites: number | null;
  };
  membership: UserMembership | null;
}

export type UserCreatedSort = 'created_at_desc' | 'created_at_asc';

export interface UserListQuery {
  page?: number;
  pageSize?: number;
  phone?: string;
  nickname?: string;
  sort?: UserCreatedSort;
  accountType?: AccountTypeFilter;
}

export interface UserListResult {
  list: AdminUserListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  classification: UserClassification | null;
}
