import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { generatePath, Link, useLocation, useParams } from 'react-router-dom';
import { readSelection, selectedOption } from '../../features/product/configuration';
import { AddToCartButton } from '../../components/common/AddToCartButton';
import { EmptyState } from '../../components/common/EmptyState';
import { FavoriteButton } from '../../components/common/FavoriteButton';
import { ProductRating } from '../../components/common/ProductRating';
import { Alert, Button, Spinner } from '../../components/ui';
import { ProductGallery } from '../../features/product/ProductGallery';
import { ProductConfigurator } from '../../features/product/ProductConfigurator';
import { ProductReviews } from '../../features/reviews/ProductReviews';
import { useRequest } from '../../hooks/useRequest';
import { useCatalogChanges } from '../../hooks/useCatalogChanges';
import { PATHS } from '../../router/paths';
import { ApiError } from '../../services/api/ApiError';
import { productService } from '../../services/catalogServices';
import type { Product } from '../../types/product.types';
import { formatPrice } from '../../utils/formatPrice';
import styles from './ProductDetailsPage.module.css';

function ProductBreadcrumbs({ product }: { product: Product }) {
  return (
    <nav aria-label="Хлебные крошки" className={styles.crumbs}>
      <Link to={PATHS.home}>Главная</Link>
      <ChevronRight size={14} aria-hidden="true" />
      <Link to={PATHS.catalog}>Каталог мебели</Link>
      <ChevronRight size={14} aria-hidden="true" />
      <Link to={generatePath(PATHS.category, { categoryId: product.categoryId })}>
        {product.categoryName}
      </Link>
      <ChevronRight size={14} aria-hidden="true" />
      <span aria-current="page">{product.name}</span>
    </nav>
  );
}

function ProductDescription({ product }: { product: Product }) {
  return (
    <div className={styles.description}>
      <section id="description">
        <h2>Описание</h2>
        <p>{product.description || 'Описание пока не добавлено.'}</p>
        <div id="warranty" className={styles.warranty}>
          <ShieldCheck aria-hidden="true" size={23} />
          <h3>Гарантия</h3>
          <p>{product.warranty || 'Информация о гарантии не указана.'}</p>
        </div>
      </section>
      <section id="characteristics">
        <h2>Характеристики</h2>
        <dl>
          <div>
            <dt>Категория</dt>
            <dd>{product.categoryName}</dd>
          </div>
          <div>
            <dt>Материалы</dt>
            <dd>{product.materials.map((item) => item.name).join(', ') || 'Нет доступных'}</dd>
          </div>
          <div>
            <dt>Цвета</dt>
            <dd>{product.colors.map((item) => item.name).join(', ') || 'Нет доступных'}</dd>
          </div>
          {product.parameters.map((parameter) => (
            <div key={parameter.id}>
              <dt>{parameter.name}</dt>
              <dd>
                {parameter.values.map((item) => item.value).join(', ') || 'Нет значений'}{' '}
                {parameter.unit}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function Unavailable() {
  return (
    <>
      <title>Изделие недоступно — FurnitureStore</title>
      <EmptyState
        heading="h1"
        title="Изделие недоступно"
        description="Изделие не найдено или снято с показа."
        action={<Link to={PATHS.catalog}>Вернуться в каталог</Link>}
      />
    </>
  );
}

function ProductOverview({ product, search }: { product: Product; search: string }) {
  const initial = readSelection(useLocation().state);
  const [selection, setSelection] = useState(() => {
    const params = new URLSearchParams(search);
    return (
      initial ?? {
        materialId: selectedOption(product.materials, params.get('materialId'))?.id ?? '',
        colorId: selectedOption(product.colors, params.get('colorId'))?.id ?? '',
      }
    );
  });
  const color = product.colors.find((option) => option.id === selection.colorId);
  const material = product.materials.find((option) => option.id === selection.materialId);
  return (
    <div className={styles.layout}>
      <div className={styles.visual}>
        <ProductGallery
          color={color}
          material={material}
          images={product.images}
          name={product.name}
        />
        <div className={styles.actions}>
          <FavoriteButton product={product} />
          <a href="#reviews">
            <ProductRating
              averageRating={product.averageRating}
              reviewCount={product.reviewCount}
            />
          </a>
        </div>
      </div>
      <div>
        <div className={styles.info}>
          <span>Базовая стоимость</span>
          <strong>{formatPrice(product.basePrice)}</strong>
          {product.description && <p>{product.description.split(/(?<=[.!?])\s/)[0]}</p>}
        </div>
        {(!material || !color) && (
          <Alert variant="warning">
            Сохранённая отделка недоступна. Выберите доступные материал и цвет.
          </Alert>
        )}
        <ProductConfigurator
          product={product}
          colorId={color?.id ?? ''}
          materialId={material?.id ?? ''}
          initial={initial}
          action={(configuration, unitPrice) => (
            <AddToCartButton
              product={product}
              configuration={configuration}
              previewPrice={unitPrice}
            />
          )}
          onChange={setSelection}
        />
      </div>
    </div>
  );
}

function ProductDetails({ id }: { id: string }) {
  const request = useCallback((signal: AbortSignal) => productService.getById(id, signal), [id]);
  const { data: product, loading, error, retry, refresh } = useRequest(request);
  useCatalogChanges(refresh);
  const { hash, search } = useLocation();
  const activeId = product?.id;
  useEffect(() => {
    if (!activeId) return;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [activeId, hash]);

  if (loading)
    return (
      <div className={styles.feedback}>
        <Spinner label="Загрузка изделия" />
      </div>
    );
  if (error instanceof ApiError && (error.status === 404 || error.code === 'PRODUCT_NOT_AVAILABLE'))
    return <Unavailable />;
  if (error || !product)
    return (
      <div className={styles.feedback}>
        <h1>Карточка изделия</h1>
        <Alert variant="error">Не удалось загрузить изделие.</Alert>
        <Button onClick={retry}>Повторить</Button>
      </div>
    );
  if (!product.isActive) return <Unavailable />;
  return (
    <>
      <title>{product.name + ' — FurnitureStore'}</title>
      <ProductBreadcrumbs product={product} />
      <h1 className={styles.title}>{product.name}</h1>
      <ProductOverview key={search} product={product} search={search} />
      <nav className={styles.links} aria-label="Об изделии">
        <a href="#description">Описание</a>
        <a href="#characteristics">Характеристики</a>
        <a href="#reviews">Отзывы ({product.reviewCount})</a>
        <a href="#warranty">Гарантия</a>
      </nav>
      <ProductDescription product={product} />
      <ProductReviews product={product} onChanged={refresh} />
    </>
  );
}

export function ProductDetailsPage() {
  const { productId } = useParams();
  if (
    !productId ||
    !/^\d{1,19}$/.test(productId) ||
    BigInt(productId) < 1n ||
    BigInt(productId) > 9223372036854775807n
  )
    return <Unavailable />;
  return <ProductDetails key={productId} id={productId} />;
}
