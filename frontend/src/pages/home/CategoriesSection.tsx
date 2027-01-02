import { ProductSketch } from '../../components/common/ProductSketch';
import { Suspense } from 'react';
import { ArrowRight, ArrowUpRight, ImageOff } from 'lucide-react';
import { useCatalogChanges } from '../../hooks/useCatalogChanges';
import { Await, generatePath, Link, useLoaderData, useRevalidator } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { Alert, Button, Spinner } from '../../components/ui';
import { PATHS } from '../../router/paths';
import type { Category } from '../../types/product.types';
import styles from './HomePage.module.css';

function CategoryCard({ category }: { category: Category }) {
  const { id, name, imageUrl } = category;
  const fallback = <ImageOff size={32} strokeWidth={1.5} aria-label="Нет изображения" />;
  return (
    <Link className={styles.category} to={generatePath(PATHS.category, { categoryId: id })}>
      <div className={styles.preview}>
        {imageUrl ? <ProductSketch alt="" url={imageUrl} fallback={fallback} /> : fallback}
      </div>
      <span>
        {name}
        <ArrowUpRight size={18} aria-hidden="true" />
      </span>
    </Link>
  );
}

function CategoryGrid({ items }: { items: Category[] }) {
  if (!items.length) {
    return (
      <EmptyState
        heading="h3"
        title="Пока нет доступных категорий"
        description="Вы можете запросить расчёт по своему эскизу."
      />
    );
  }
  return (
    <div className={styles.grid}>
      {items.map((category) => (
        <CategoryCard key={category.id} category={category} />
      ))}
    </div>
  );
}

export function CategoriesSection() {
  const { categories } = useLoaderData<{ categories: Promise<Category[]> }>();
  const { revalidate, state } = useRevalidator();
  useCatalogChanges((changed) => {
    if (changed.includes('categories')) void revalidate();
  });
  return (
    <section aria-labelledby="categories-title">
      <div className={styles.heading}>
        <h2 id="categories-title">Категории мебели</h2>
        <Link to={PATHS.catalog} className={styles.textLink}>
          Весь каталог <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <Suspense
        fallback={
          <div className={styles.loading}>
            <Spinner label="Загрузка категорий" />
          </div>
        }
      >
        <Await
          resolve={categories}
          errorElement={
            <div className={styles.loading}>
              <Alert variant="error">Не удалось загрузить категории.</Alert>
              <Button
                variant="secondary"
                loading={state === 'loading'}
                onClick={() => void revalidate()}
              >
                Повторить
              </Button>
            </div>
          }
        >
          {(items: Category[]) => <CategoryGrid items={items} />}
        </Await>
      </Suspense>
    </section>
  );
}
