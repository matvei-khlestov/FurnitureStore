import { generatePath, Link, useLoaderData, useRevalidator } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { Alert, Button, Spinner } from '../../components/ui';
import { PATHS } from '../../router/paths';
import type { categoryService } from '../../services/catalogServices';
import styles from './CatalogPage.module.css';

export function CatalogPage() {
  const categories = useLoaderData<typeof categoryService.getAll>();
  return (
    <>
      <title>Каталог мебели — FurnitureStore</title>
      <EmptyState
        heading="h1"
        title="Каталог мебели"
        description={
          categories.length
            ? 'Каталог в разработке. Готовим первые коллекции.'
            : 'Пока нет доступных категорий.'
        }
        action={
          categories.length > 0 && (
            <nav className={styles.categories} aria-label="Категории мебели">
              {categories.map(({ id, name }) => (
                <Link key={id} to={generatePath(PATHS.category, { categoryId: id })}>
                  {name}
                </Link>
              ))}
            </nav>
          )
        }
      />
    </>
  );
}

export function CatalogLoading() {
  return (
    <div className={styles.loading}>
      <Spinner label="Загрузка категорий" />
    </div>
  );
}

export function CatalogError() {
  const { revalidate, state } = useRevalidator();
  return (
    <EmptyState
      heading="h1"
      title="Каталог мебели"
      action={
        <>
          <Alert variant="error">Не удалось загрузить категории.</Alert>
          <Button onClick={() => void revalidate()} loading={state === 'loading'}>
            Повторить
          </Button>
        </>
      }
    />
  );
}
