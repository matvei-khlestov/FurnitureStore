import { Armchair, Heart, LayoutGrid, ShoppingCart, UserRound } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Container } from '../components/ui';
import { LogoutButton } from '../features/auth/LogoutButton';
import { useAuth } from '../hooks/useAuth';
import { PATHS } from '../router/paths';
import styles from './Layouts.module.css';

const CURRENT_YEAR = new Date().getFullYear();
const ACCOUNT_LINKS = [
  { path: PATHS.favorites, label: 'Избранное', icon: Heart },
  { path: PATHS.profile, label: 'Личный кабинет', icon: UserRound },
  { path: PATHS.cart, label: 'Корзина', icon: ShoppingCart },
];

export function MainLayout() {
  const { user, isInitializing } = useAuth();
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#content">
        Перейти к содержимому
      </a>
      <header className={styles.header}>
        <Container className={styles.bar}>
          <Link className={styles.brand} to={PATHS.home} aria-label="FurnitureStore — Главная">
            <Armchair size={34} strokeWidth={1.7} aria-hidden="true" />
            FurnitureStore
          </Link>
          <NavLink className={styles.catalog} to={PATHS.catalog}>
            <LayoutGrid size={18} aria-hidden="true" />
            Каталог
          </NavLink>
          <nav className={styles.account} aria-label="Разделы покупателя">
            {ACCOUNT_LINKS.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} aria-label={label} title={label}>
                <Icon size={23} strokeWidth={1.65} aria-hidden="true" />
              </NavLink>
            ))}
          </nav>
        </Container>
      </header>
      <main id="content" className={styles.main} tabIndex={-1}>
        <Container>
          <Outlet />
        </Container>
      </main>
      <footer className={styles.footer}>
        <Container className={styles.bar}>
          <span>© {CURRENT_YEAR} FurnitureStore</span>
          {!isInitializing &&
            (user ? (
              <>
                <Link to={user.role === 'ADMIN' ? PATHS.admin : PATHS.profile}>
                  {user.role === 'ADMIN' ? 'Панель администратора' : 'Личный кабинет'}
                </Link>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link to={PATHS.login}>Вход</Link>
                <Link to={PATHS.register}>Регистрация</Link>
              </>
            ))}
        </Container>
      </footer>
    </div>
  );
}
