import { useState } from 'react';
import { Armchair, ArrowUpRight, Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { IconButton } from '../components/ui';
import { ADMIN_LINKS } from '../features/admin/navigation';
import { LogoutButton } from '../features/auth/LogoutButton';
import { useAuth } from '../hooks/useAuth';
import { PATHS } from '../router/paths';
import styles from './AdminLayout.module.css';

function Sidebar() {
  const [expanded, setExpanded] = useState(false);
  return (
    <aside className={styles.sidebar}>
      <div className={styles.bar}>
        <Link className={styles.brand} to={PATHS.admin}>
          <Armchair size={30} strokeWidth={1.7} aria-hidden="true" />
          FurnitureStore
        </Link>
        <IconButton
          className={styles.toggle}
          icon={expanded ? X : Menu}
          label={expanded ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={expanded}
          aria-controls="admin-menu"
          onClick={() => setExpanded(!expanded)}
        />
      </div>
      <nav
        id="admin-menu"
        className={expanded ? styles.open : ''}
        aria-label="Управление магазином"
      >
        {ADMIN_LINKS.map((link) => {
          const { path, icon: Icon, title } = link;
          const item = (
            <>
              <Icon size={20} aria-hidden="true" />
              {title}
            </>
          );
          return 'upcoming' in link ? (
            <span key={path}>
              {item}
              <small>Позже</small>
            </span>
          ) : (
            <NavLink
              key={path}
              to={path}
              end={path === PATHS.admin}
              onClick={() => setExpanded(false)}
            >
              {item}
            </NavLink>
          );
        })}
        <Link className={styles.store} to={PATHS.home}>
          <ArrowUpRight size={20} aria-hidden="true" />В магазин
        </Link>
      </nav>
    </aside>
  );
}

export function AdminLayout() {
  const { user, accessToken } = useAuth();
  const { pathname } = useLocation();
  const section = ADMIN_LINKS.find(
    ({ path }) => pathname === path || (path !== PATHS.admin && pathname.startsWith(path + '/')),
  );
  return (
    <div className={styles.layout}>
      <Sidebar key={pathname} />
      <div>
        <header className={styles.header}>
          <strong>{section?.title}</strong>
          <div className={styles.identity}>
            {user?.firstName} {user?.lastName}
            <small>Администратор</small>
          </div>
          <LogoutButton iconOnly />
        </header>
        <main className={styles.content} key={accessToken}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
