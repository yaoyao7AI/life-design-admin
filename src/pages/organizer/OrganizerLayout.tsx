import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import { Button } from '../../components/ui';
import { findOrganizerNav, organizerNavItems } from '../../config/organizerNav';
import { useAuth } from '../../auth/useAuth';
import { useOrganizerAuth } from '../../organizer-auth/useOrganizerAuth';
import '../events/events.css';

function OrganizerGate({ children }: { children: ReactNode }) {
  const { loading, error, blocked, retry } = useOrganizerAuth();
  const { logout } = useAuth();

  if (loading) {
    return (
      <div className="events-gate" role="status" aria-live="polite">
        <div className="events-gate__spinner" />
        <p className="events-gate__text">正在接入主办方活动服务…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="events-gate events-gate--error" role="alert">
        <div className="events-gate__title">无法进入主办方工作台</div>
        <p className="events-gate__text">{error}</p>
        {blocked ? (
          <Button variant="primary" onClick={() => void logout()}>
            返回登录
          </Button>
        ) : (
          <Button variant="primary" onClick={retry}>
            重新接入
          </Button>
        )}
      </div>
    );
  }

  return <>{children}</>;
}

export default function OrganizerLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const current = findOrganizerNav(pathname);
  const { currentUser, logout } = useAuth();

  return (
    <div className="events-shell">
      <aside className={`events-sidebar ${sidebarOpen ? 'events-sidebar--open' : ''}`}>
        <div className="events-sidebar__brand">
          <div className="events-sidebar__logo">
            <Icon name="crown" size={16} />
          </div>
          <div className="events-sidebar__brand-text">
            <div className="events-sidebar__brand-title">主办方工作台</div>
            <div className="events-sidebar__brand-sub">
              {currentUser?.name || '主办方'}
            </div>
          </div>
        </div>
        <nav className="events-sidebar__nav">
          {organizerNavItems.map((item) => (
            <NavLink
              key={item.key}
              to={item.path}
              className={({ isActive }) =>
                `events-nav-item ${isActive ? 'events-nav-item--active' : ''}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              {item.icon && <Icon name={item.icon} size={16} />}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="events-sidebar__footer">
          <button
            type="button"
            className="events-sidebar__back"
            onClick={() => void logout()}
          >
            退出登录
          </button>
        </div>
      </aside>
      <div
        className={`events-backdrop ${sidebarOpen ? 'events-backdrop--show' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <div className="events-main">
        <header className="events-header">
          <button
            type="button"
            className="events-header__menu"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="切换菜单"
          >
            <Icon name="menu" size={18} />
          </button>
          <div className="events-header__title">{current?.label || '主办方工作台'}</div>
        </header>
        <main className="events-content">
          <div className="events-content__inner dyl-fade-in">
            <OrganizerGate>
              <Outlet />
            </OrganizerGate>
          </div>
        </main>
      </div>
    </div>
  );
}
