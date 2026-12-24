import { Armchair, Heart, LayoutGrid, Search, ShoppingCart, UserRound, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Container, IconButton } from '../components/ui';
import { LogoutButton } from '../features/auth/LogoutButton';
import { catalogUrl, readCatalogQuery } from '../features/catalog/catalogQuery';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useFavorites } from '../hooks/useFavorites';
import { formatCount } from '../utils/formatCount';
import { PATHS } from '../router/paths';
import styles from './Layouts.module.css';

const CURRENT_YEAR = new Date().getFullYear();
function CartLink() {
  const { totalQuantity: count, dismissNotice } = useCart();
  const label = count
    ? 'Корзина, ' + formatCount(count, 'изделие', 'изделия', 'изделий')
    : 'Корзина';
  return (
    <NavLink
      className={styles.countLink}
      to={PATHS.cart}
      aria-label={label}
      title={label}
      onClick={dismissNotice}
    >
      <ShoppingCart size={23} strokeWidth={1.65} aria-hidden="true" />
      {count > 0 && (
        <span className={styles.counter} aria-hidden="true">
          {count > 999 ? '999+' : count}
        </span>
      )}
    </NavLink>
  );
}
function CartNotice() {
  const { notice, dismissNotice } = useCart();
  const { pathname } = useLocation();
  if (!notice || (notice.success && pathname === PATHS.cart)) return null;
  return (
    <Alert variant={notice.success ? 'success' : 'error'} className={styles.noticeBar}>
      {notice.message}
      {notice.success && (
        <Link to={PATHS.cart} onClick={dismissNotice}>
          Перейти в корзину
        </Link>
      )}
      <IconButton icon={X} label="Закрыть уведомление о корзине" onClick={dismissNotice} />
    </Alert>
  );
}

function FavoritesLink() {
  const { count } = useFavorites();
  const label = count
    ? 'Избранное, ' + formatCount(count, 'товар', 'товара', 'товаров')
    : 'Избранное';
  return (
    <NavLink className={styles.countLink} to={PATHS.favorites} aria-label={label} title={label}>
      <Heart size={23} strokeWidth={1.65} aria-hidden="true" />
      {count > 0 && (
        <span className={styles.counter} aria-hidden="true">
          {count}
        </span>
      )}
    </NavLink>
  );
}

function FavoritesNotice() {
  const { notice, dismissNotice } = useFavorites();
  if (!notice) return null;
  return (
    <Alert variant="error" className={styles.noticeBar}>
      {notice}
      <IconButton icon={X} label="Закрыть уведомление" onClick={dismissNotice} />
    </Alert>
  );
}

function SearchBar() {
  const { pathname, search, key } = useLocation();
  const navigate = useNavigate();
  const query = readCatalogQuery(pathname, search);
  return (
    <form
      role="search"
      className={styles.search}
      onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get('search');
        void navigate(
          catalogUrl({ ...query, search: typeof value === 'string' ? value : '', page: 0 }),
        );
      }}
    >
      <input
        key={key}
        type="search"
        name="search"
        aria-label="Поиск мебели"
        placeholder="Поиск мебели"
        defaultValue={query.search ?? ''}
      />
      <IconButton type="submit" icon={Search} label="Искать в каталоге" />
    </form>
  );
}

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
          <SearchBar />
          <nav className={styles.account} aria-label="Разделы покупателя">
            {user?.role !== 'ADMIN' && <FavoritesLink />}
            <NavLink
              to={PATHS.profile}
              aria-label="Личный кабинет"
              title={user ? user.firstName + ' · Личный кабинет' : 'Личный кабинет'}
            >
              <UserRound size={23} strokeWidth={1.65} aria-hidden="true" />
            </NavLink>
            {user?.role !== 'ADMIN' && <CartLink />}
            {user && <LogoutButton iconOnly />}
          </nav>
        </Container>
      </header>
      <main id="content" className={styles.main} tabIndex={-1}>
        <Container>
          <Outlet />
        </Container>
      </main>
      <div className={styles.notices}>
        <FavoritesNotice />
        <CartNotice />
      </div>
      <footer className={styles.footer}>
        <Container className={styles.bar}>
          <span>© {CURRENT_YEAR} FurnitureStore</span>
          <Link to={PATHS.home}>Главная</Link>
          <Link to={PATHS.catalog}>Каталог</Link>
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
