import { useMemo } from 'react';
import { ChevronRight, SearchX } from 'lucide-react';
import { Link, Navigate, useLoaderData, useLocation, useRevalidator } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { ProductCard } from '../../components/common/ProductCard';
import { Alert, Badge, Button, Spinner } from '../../components/ui';
import { ActiveFilters, CatalogFilters } from '../../features/catalog/CatalogFilters';
import { CatalogPagination } from '../../features/catalog/CatalogPagination';
import { catalogUrl, readCatalogQuery } from '../../features/catalog/catalogQuery';
import type { CatalogOptions, loadCatalogOptions } from '../../features/catalog/loadCatalogOptions';
import { useProducts } from '../../features/catalog/useProducts';
import { useCatalogChanges } from '../../hooks/useCatalogChanges';
import { PATHS } from '../../router/paths';
import type { Category, ProductQuery } from '../../types/product.types';
import { formatCount } from '../../utils/formatCount';
import styles from './CatalogPage.module.css';

function CatalogBreadcrumbs({ category }: { category?: string }) {
  return (
    <nav className={styles.crumbs} aria-label="Хлебные крошки">
      <Link to={PATHS.home}>Главная</Link>
      <ChevronRight size={14} aria-hidden="true" />
      {category ? (
        <>
          <Link to={PATHS.catalog}>Каталог мебели</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{category}</span>
        </>
      ) : (
        <span aria-current="page">Каталог мебели</span>
      )}
    </nav>
  );
}

export function CatalogPage() {
  const options = useLoaderData<typeof loadCatalogOptions>();
  const { revalidate } = useRevalidator();
  useCatalogChanges((changed) => {
    if (changed.some((key) => key !== 'products')) void revalidate();
  });
  const { pathname, search } = useLocation();
  const query = useMemo(() => readCatalogQuery(pathname, search), [pathname, search]);
  const category = options.categories.find(({ id }) => id === query.categoryId);
  if (query.categoryId && !category) {
    return (
      <>
        <title>Категория недоступна — FurnitureStore</title>
        <CatalogBreadcrumbs category="Категория недоступна" />
        <EmptyState
          heading="h1"
          title="Категория недоступна"
          description="Такой категории нет или она скрыта."
          action={<Link to={PATHS.catalog}>Вернуться в каталог</Link>}
        />
      </>
    );
  }
  const canonical = catalogUrl({
    ...query,
    materialId: options.materials.find(({ id }) => id === query.materialId)?.id,
    colorId: options.colors.find(({ id }) => id === query.colorId)?.id,
  });
  if (pathname + search !== canonical) return <Navigate to={canonical} replace />;
  return <CatalogView query={query} options={options} category={category} />;
}

interface CatalogViewProps {
  query: ProductQuery;
  options: CatalogOptions;
  category?: Category;
}

function CatalogView({ query, options, category }: CatalogViewProps) {
  const { page, retry } = useProducts(query);
  const title = category?.name ?? 'Каталог мебели';
  const last = page ? Math.max(0, page.totalPages - 1) : 0;
  if (page && (query.page ?? 0) > last) {
    return <Navigate replace to={catalogUrl({ ...query, page: last })} />;
  }
  return (
    <>
      <title>{title + ' — FurnitureStore'}</title>
      <CatalogBreadcrumbs category={category?.name} />
      <div className={styles.title}>
        <h1 id="catalog-heading" tabIndex={-1}>
          {title}
        </h1>
        <span role="status">
          {page && <Badge>{formatCount(page.totalElements, 'товар', 'товара', 'товаров')}</Badge>}
        </span>
      </div>
      <div className={styles.layout}>
        <CatalogFilters options={options} query={query} />
        <section aria-label="Товары" aria-busy={page === undefined}>
          <ActiveFilters options={options} query={query} />
          <ProductResults options={options} query={query} page={page} retry={retry} />
        </section>
      </div>
    </>
  );
}

interface ProductResultsProps extends ReturnType<typeof useProducts> {
  options: CatalogOptions;
  query: ProductQuery;
}

function ProductResults({ options, query, page, retry }: ProductResultsProps) {
  if (page === undefined) return <CatalogLoading />;
  if (page === null) return <LoadError retry={retry} />;
  if (page.content.length === 0) return <NoResults query={query} />;

  const color = options.colors.find((item) => item.id === query.colorId);
  const material = options.materials.find((item) => item.id === query.materialId);
  return (
    <>
      <div className={styles.grid}>
        {page.content.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            color={color}
            material={material}
            priority={index < 3}
          />
        ))}
      </div>
      <CatalogPagination query={query} page={page.page} totalPages={page.totalPages} />
    </>
  );
}

function NoResults({ query }: { query: ProductQuery }) {
  const filtered = query.materialId || query.colorId || query.categoryId;
  const title = query.search
    ? 'По вашему запросу ничего не найдено'
    : filtered
      ? 'Нет товаров с такими параметрами'
      : 'В каталоге пока нет товаров';
  return (
    <div className={styles.feedback}>
      <EmptyState
        title={title}
        icon={<SearchX size={36} strokeWidth={1.5} />}
        description={
          query.search || filtered
            ? 'Попробуйте изменить запрос или убрать часть фильтров.'
            : undefined
        }
        action={
          query.search || filtered ? <Link to={PATHS.catalog}>Показать все товары</Link> : undefined
        }
      />
    </div>
  );
}

export function CatalogLoading() {
  return (
    <div className={styles.feedback}>
      <Spinner label="Загрузка каталога" />
    </div>
  );
}

function LoadError({ retry, loading }: { retry: () => void; loading?: boolean }) {
  return (
    <div className={styles.feedback}>
      <Alert variant="error">Не удалось загрузить каталог. Попробуйте ещё раз.</Alert>
      <Button onClick={retry} loading={loading}>
        Повторить
      </Button>
    </div>
  );
}

export function CatalogError() {
  const { revalidate, state } = useRevalidator();
  return (
    <>
      <title>Каталог мебели — FurnitureStore</title>
      <h1>Каталог мебели</h1>
      <LoadError retry={() => void revalidate()} loading={state === 'loading'} />
    </>
  );
}
