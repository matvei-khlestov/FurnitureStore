import { ArrowLeft } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Container } from '../components/ui';
import { LogoutButton } from '../features/auth/LogoutButton';
import { ADMIN_LINKS, PATHS } from '../router/paths';
import styles from './Layouts.module.css';

export function AdminLayout() {
  return (
    <Container className={styles.admin}>
      <nav aria-label="Управление магазином">
        <Link to={PATHS.home}>
          <ArrowLeft size={18} aria-hidden="true" />В магазин
        </Link>
        {ADMIN_LINKS.map(({ path, title }) => (
          <NavLink key={path} to={path} end>
            {title}
          </NavLink>
        ))}
        <LogoutButton />
      </nav>
      <main className={styles.main}>
        <Outlet />
      </main>
    </Container>
  );
}
