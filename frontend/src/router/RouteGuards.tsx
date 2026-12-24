import { matchPath, parsePath, Navigate, Outlet, useLocation } from 'react-router-dom';
import { readSelection } from '../features/product/configuration';
import { Spinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { CUSTOMER_ROUTES, PATHS } from './paths';

function returnPath(state: unknown) {
  if (!state || typeof state !== 'object' || !('from' in state)) return PATHS.home;
  const { from } = state;
  if (typeof from !== 'string' || from.includes('\\')) return PATHS.home;
  const { pathname } = parsePath(from);
  if (pathname && /^\/products\/[1-9]\d*$/.test(pathname)) return from;
  if (pathname && /^\/catalog(?:\/[1-9]\d*)?$/.test(pathname)) return from;
  return pathname && CUSTOMER_ROUTES.some(({ path }) => matchPath(path, pathname))
    ? from
    : PATHS.home;
}

export function ProtectedRoute() {
  const { isAuthenticated, isInitializing } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (isInitializing) return <Spinner label="Проверка сессии" />;
  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to={PATHS.login} replace state={{ from: pathname + search + hash }} />
  );
}

export function AdminRoute() {
  const { user } = useAuth();
  return user?.role === 'ADMIN' ? <Outlet /> : <Navigate to={PATHS.home} replace />;
}

export function GuestRoute() {
  const { user, isInitializing } = useAuth();
  const { state } = useLocation();
  if (isInitializing) return <Spinner label="Проверка сессии" />;
  if (!user) return <Outlet />;
  const to = user.role === 'ADMIN' ? PATHS.admin : returnPath(state);
  const selection = to.startsWith('/products/') ? readSelection(state) : undefined;
  return <Navigate to={to} state={selection ? { selection } : null} replace />;
}
