import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import AdminLayout from './components/layout/AdminLayout';
import RequireAuth from './components/auth/RequireAuth';
import PermissionRoute from './components/auth/PermissionRoute';
import { PERMISSIONS } from './auth/permissions';
import ArticlesPage from './pages/growth/ArticlesPage';
import ArticleEditorPage from './pages/growth/ArticleEditorPage';
import TopicsPage from './pages/growth/TopicsPage';
import HomeConfigPage from './pages/growth/HomeConfigPage';
import CoursesPage from './pages/growth/CoursesPage';
import AnalyticsPage from './pages/growth/AnalyticsPage';
import MemberContentPage from './pages/growth/MemberContentPage';
import DesignLibraryCategoriesPage from './pages/growth/design-library/CategoriesPage';
import DesignLibraryTemplatesPage from './pages/growth/design-library/TemplatesPage';
import TemplateEditorPage from './pages/growth/design-library/TemplateEditorPage';
import DesignLibraryTagsPage from './pages/growth/design-library/TagsPage';
import DesignLibraryAnalyticsPage from './pages/growth/design-library/AnalyticsPage';
import DesignLibraryCollectionsPage from './pages/growth/design-library/CollectionsPage';
import AffirmationsList from './pages/AffirmationsList';
import CreateAffirmation from './pages/CreateAffirmation';
import EditAffirmation from './pages/EditAffirmation';
import PlayAffirmation from './pages/PlayAffirmation';
import LoginPage from './pages/Login/LoginPage';
import ConsolePage from './pages/Console/ConsolePage';
import EventsLayout from './pages/events/EventsLayout';
import EventsHomePage from './pages/events/EventsHomePage';
import EventsPlaceholderPage from './pages/events/EventsPlaceholderPage';
import OrganizationsPage from './pages/events/OrganizationsPage';
import ActivitiesPage from './pages/events/ActivitiesPage';
import ActivityFormPage from './pages/events/ActivityFormPage';
import ActivityDetailPage from './pages/events/ActivityDetailPage';
import RegistrationsPage from './pages/events/RegistrationsPage';
import RegistrationDetailPage from './pages/events/RegistrationDetailPage';
import UsersPage from './pages/users/UsersPage';
import UserDetailPage from './pages/users/UserDetailPage';
import ChangePasswordPage from './pages/Login/ChangePasswordPage';
import OrganizerAccountsPage from './pages/system/OrganizerAccountsPage';
import OrganizerLayout from './pages/organizer/OrganizerLayout';
import OrganizerActivitiesPage from './pages/organizer/OrganizerActivitiesPage';
import OrganizerActivityFormPage from './pages/organizer/OrganizerActivityFormPage';
import OrganizerRegistrationsPage from './pages/organizer/OrganizerRegistrationsPage';
import { EventsAuthProvider } from './events-auth/EventsAuthContext';
import { OrganizerAuthProvider } from './organizer-auth/OrganizerAuthContext';
import { useAuth } from './auth/useAuth';
import './App.css';
import './pages/Login/login.css';

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

function ProtectedOutlet() {
  return (
    <RequireAuth>
      <Outlet />
    </RequireAuth>
  );
}

function GrowthGuard() {
  return (
    <PermissionRoute permission={PERMISSIONS.GROWTH_ACCESS}>
      <Outlet />
    </PermissionRoute>
  );
}

function EventsGuard() {
  return (
    <PermissionRoute permission={PERMISSIONS.EVENTS_ACCESS}>
      <Outlet />
    </PermissionRoute>
  );
}

function UsersGuard() {
  return (
    <PermissionRoute permission={PERMISSIONS.SYSTEM_ACCESS}>
      <Outlet />
    </PermissionRoute>
  );
}

function OrganizerGuard() {
  const { permissionsLoaded, hasPermission } = useAuth();
  if (!permissionsLoaded) {
    return (
      <div className="auth-loading" role="status">
        <div className="auth-loading__spinner" />
        <p>正在加载权限…</p>
      </div>
    );
  }
  if (!hasPermission(PERMISSIONS.ORGANIZER_ACCESS)) {
    return (
      <div className="auth-organizer-hint">
        <h1>没有主办方工作台权限</h1>
        <p>当前账号不能进入主办方业务页面。</p>
      </div>
    );
  }
  return <Outlet />;
}

function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <div className="app">
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedOutlet />}>
            <Route path="/console" element={<ConsolePage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />

            {/* 成长运营中心 + 遗留成长后台页 */}
            <Route element={<GrowthGuard />}>
              <Route element={<AdminLayout />}>
                <Route path="/growth/articles" element={<ArticlesPage />} />
                <Route
                  path="/growth/articles/new"
                  element={<ArticleEditorPage />}
                />
                <Route
                  path="/growth/articles/:id/edit"
                  element={<ArticleEditorPage />}
                />
                <Route path="/growth/topics" element={<TopicsPage />} />
                <Route path="/growth/home" element={<HomeConfigPage />} />
                <Route path="/growth/courses" element={<CoursesPage />} />
                <Route path="/growth/analytics" element={<AnalyticsPage />} />
                <Route path="/growth/members" element={<MemberContentPage />} />
                <Route
                  path="/growth/design-library"
                  element={<Navigate to="/growth/design-library/templates" replace />}
                />
                <Route
                  path="/growth/design-library/categories"
                  element={<DesignLibraryCategoriesPage />}
                />
                <Route
                  path="/growth/design-library/templates"
                  element={<DesignLibraryTemplatesPage />}
                />
                <Route
                  path="/growth/design-library/templates/new"
                  element={<TemplateEditorPage />}
                />
                <Route
                  path="/growth/design-library/templates/:id/edit"
                  element={<TemplateEditorPage />}
                />
                <Route
                  path="/growth/design-library/tags"
                  element={<DesignLibraryTagsPage />}
                />
                <Route
                  path="/growth/design-library/analytics"
                  element={<DesignLibraryAnalyticsPage />}
                />
                <Route
                  path="/growth/design-library/collections"
                  element={<DesignLibraryCollectionsPage />}
                />
                <Route path="/affirmations" element={<AffirmationsList />} />
              </Route>
              <Route path="/create" element={<CreateAffirmation />} />
              <Route path="/edit/:id" element={<EditAffirmation />} />
            </Route>

            <Route element={<UsersGuard />}>
              <Route element={<AdminLayout />}>
                <Route path="/users" element={<UsersPage />} />
                <Route path="/users/:id" element={<UserDetailPage />} />
                <Route path="/system/organizer-accounts" element={<OrganizerAccountsPage />} />
              </Route>
            </Route>

            {/* 探索运营中心（内部平台运营） */}
            <Route element={<EventsGuard />}>
              <Route
                path="/events"
                element={
                  <EventsAuthProvider>
                    <EventsLayout />
                  </EventsAuthProvider>
                }
              >
                <Route index element={<EventsHomePage />} />
                <Route path="organizations" element={<OrganizationsPage />} />
                <Route path="activities/new" element={<ActivityFormPage />} />
                <Route path="activities/:id/edit" element={<ActivityFormPage />} />
                <Route path="activities/:id" element={<ActivityDetailPage />} />
                <Route path="activities" element={<ActivitiesPage />} />
                <Route
                  path="registrations/:id"
                  element={
                    <RegistrationDetailPage
                      backTo="/events/registrations"
                      activityHref={(activityId) => `/events/activities/${activityId}`}
                    />
                  }
                />
                <Route path="registrations" element={<RegistrationsPage />} />
                <Route
                  path="users"
                  element={
                    <EventsPlaceholderPage
                      title="用户管理"
                      description="活动用户与参与者管理。"
                      comingSoon
                    />
                  }
                />
                <Route
                  path="finance"
                  element={
                    <EventsPlaceholderPage
                      title="财务中心"
                      description="活动相关财务数据。"
                      comingSoon
                    />
                  }
                />
                <Route
                  path="reviews"
                  element={
                    <EventsPlaceholderPage
                      title="审核管理"
                      description="活动与内容审核。"
                      comingSoon
                    />
                  }
                />
              </Route>
            </Route>

            <Route element={<OrganizerGuard />}>
              <Route
                path="/organizer"
                element={
                  <OrganizerAuthProvider>
                    <OrganizerLayout />
                  </OrganizerAuthProvider>
                }
              >
                <Route index element={<Navigate to="activities" replace />} />
                <Route path="activities" element={<OrganizerActivitiesPage />} />
                <Route path="activities/new" element={<OrganizerActivityFormPage />} />
                <Route path="activities/:id/edit" element={<OrganizerActivityFormPage />} />
                <Route path="registrations" element={<OrganizerRegistrationsPage />} />
                <Route
                  path="registrations/:id"
                  element={
                    <RegistrationDetailPage
                      backTo="/organizer/registrations"
                      activityHref={(activityId) => `/organizer/activities/${activityId}/edit`}
                    />
                  }
                />
              </Route>
            </Route>
          </Route>

          {/* 播放页保持公开（C 端短链场景） */}
          <Route path="/play" element={<PlayAffirmation />} />

          <Route path="/" element={<Navigate to="/console" replace />} />
          <Route path="*" element={<Navigate to="/console" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
