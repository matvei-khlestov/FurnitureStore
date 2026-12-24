import { memo } from 'react';
import { ArrowRight, ChevronRight, Heart } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { ProductCard } from '../../components/common/ProductCard';
import { Alert, Badge, Button, Spinner } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFavorites } from '../../hooks/useFavorites';
import { PATHS } from '../../router/paths';
import { formatCount } from '../../utils/formatCount';
import styles from './FavoritesPage.module.css';

const MemoizedProductCard = memo(ProductCard);

export function FavoritesPage() {
  const { user } = useAuth();
  const { items, count, loading, error, reload } = useFavorites();
  if (user?.role !== 'USER') return <Navigate to={PATHS.admin} replace />;
  const ready = !loading && !error;
  const catalogLink = (
    <Link className={styles.catalog} to={PATHS.catalog}>
      Перейти в каталог <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );

  return (
    <>
      <title>Избранное — FurnitureStore</title>
      <nav className={styles.crumbs} aria-label="Хлебные крошки">
        <Link to={PATHS.home}>Главная</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">Избранное</span>
      </nav>
      <div className={styles.title}>
        <h1>Избранное</h1>
        {ready && <Badge role="status">{formatCount(count, 'товар', 'товара', 'товаров')}</Badge>}
        {count > 0 && catalogLink}
      </div>
      {loading ? (
        <div className={styles.feedback}>
          <Spinner label="Загрузка избранного" />
        </div>
      ) : error ? (
        <div className={styles.feedback}>
          <Alert variant="error">{error}</Alert>
          <Button onClick={reload}>Повторить</Button>
        </div>
      ) : count === 0 ? (
        <div className={styles.feedback}>
          <EmptyState
            icon={<Heart size={46} strokeWidth={1.4} />}
            title="В избранном пока ничего нет"
            description="Нажимайте на сердечко в каталоге или на странице изделия, чтобы сохранить его здесь."
            action={catalogLink}
          />
        </div>
      ) : (
        <section className={styles.grid} aria-label="Избранные изделия">
          {items.map(({ product }, index) => (
            <MemoizedProductCard key={product.id} product={product} priority={index < 4} />
          ))}
        </section>
      )}
    </>
  );
}
