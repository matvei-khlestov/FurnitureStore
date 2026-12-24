import { Link, Outlet, useLocation } from 'react-router-dom';
import { Card } from '../components/ui';
import { PATHS } from '../router/paths';
import styles from './Layouts.module.css';

export function AuthLayout() {
  const { pathname } = useLocation();
  return (
    <Card className={styles.auth}>
      <Outlet />
      <nav className={styles.links} aria-label="Доступ к аккаунту">
        {pathname === PATHS.login ? (
          <>
            <Link to={PATHS.forgotPassword}>Забыли пароль?</Link>
            <Link to={PATHS.register}>Зарегистрироваться</Link>
          </>
        ) : (
          <Link to={PATHS.login}>Вернуться ко входу</Link>
        )}
      </nav>
    </Card>
  );
}
