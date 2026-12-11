import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../../auth/useAuth';
import { homePathFor } from '../../auth/homePath';

interface RequireAuthProps {
  children: ReactNode;
}

function isPasswordPath(pathname: string): boolean {
  return pathname === '/change-password' || pathname.endsWith('/change-password');
}

function isOrganizerPath(pathname: string): boolean {
  return pathname === '/organizer' || pathname.startsWith('/organizer/');
}

/** 未登录进登录页。主办方只留在主办方工作台；未改密前只留在改密页。 */
export default function RequireAuth({ children }: RequireAuthProps) {
  const { token, currentUser, permissionsLoaded, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!permissionsLoaded) {
    return (
      <div className="auth-loading" role="status" aria-live="polite">
        <div className="auth-loading__spinner" />
        <p>正在验证登录状态…</p>
      </div>
    );
  }

  if (!token || !isAuthenticated || !currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const destination = homePathFor(currentUser);
  if (currentUser.mustChangePassword && !isPasswordPath(location.pathname)) {
    return <Navigate to={destination} replace />;
  }

  if (currentUser.role === 'organizer' && !currentUser.mustChangePassword) {
    if (!isOrganizerPath(location.pathname) && !isPasswordPath(location.pathname)) {
      return <Navigate to={destination} replace />;
    }
  }

  if (currentUser.role !== 'organizer' && isOrganizerPath(location.pathname)) {
    return <Navigate to="/console" replace />;
  }

  return <>{children}</>;
}
