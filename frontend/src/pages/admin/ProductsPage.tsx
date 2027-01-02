import { useAdminData } from '../../features/admin/useAdmin';
import { useCallback, useState } from 'react';
import { Link, generatePath, useLocation, useNavigate } from 'react-router-dom';
import { Pencil, Plus, Search } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { Alert, Badge, Button, Input, Select } from '../../components/ui';
import {
  Loading,
  Preview,
  RowActions,
  RowDialog,
  Visibility,
  type RowAction,
} from '../../features/admin/AdminControls';
import { Pagination } from '../../features/catalog/CatalogPagination';
import { readCatalogQuery } from '../../features/catalog/catalogQuery';
import { DEFAULT_PAGE_SIZE, productQuery } from '../../features/catalog/productQuery';
import { useAuth } from '../../hooks/useAuth';
import { fieldText } from '../../hooks/useForm';
import { PATHS } from '../../router/paths';
import { adminService, loadDirectories } from '../../services/adminService';
import { checkSnapshot, publicationIssue } from '../../services/adminValidation';

import type { ProductQuery, ProductSummary } from '../../types/product.types';
import { formatPrice } from '../../utils/formatPrice';
import styles from '../../features/admin/Admin.module.css';
import buttons from '../../components/ui/Button.module.css';

function url(query: ProductQuery) {
  const params = productQuery(query);
  if (!query.page) params.delete('page');
  if (!query.size || query.size === DEFAULT_PAGE_SIZE) params.delete('size');
  return PATHS.adminProducts + (params.size ? '?' + params : '');
}
function edit(id: string) {
  return generatePath(PATHS.adminEditProduct, { productId: id });
}

export function ProductsPage() {
  const { accessToken: token = '' } = useAuth();
  const { search } = useLocation();
  const navigate = useNavigate();
  const query = readCatalogQuery(PATHS.catalog, search);
  const options = useAdminData(
    useCallback((signal: AbortSignal) => loadDirectories({ token, signal }), [token]),
  );
  const list = useAdminData(
    useCallback(
      (signal: AbortSignal) =>
        adminService.products(readCatalogQuery(PATHS.catalog, search), { token, signal }),
      [token, search],
    ),
  );
  const [dialog, setDialog] = useState<{ item: ProductSummary; action: RowAction }>();
  const selection = useAdminData(
    useCallback(
      async (signal: AbortSignal) => {
        if (!dialog) return;
        const product = await adminService.product(dialog.item.id, { token, signal });
        const { id, name, categoryId, isActive, basePrice, reviewCount, averageRating } = product;
        checkSnapshot(dialog.item, {
          id,
          name,
          categoryId,
          isActive,
          basePrice,
          reviewCount,
          averageRating,
          mainImageUrl: product.images.find((i) => i.isMain)?.imageUrl ?? null,
        });
        return product;
      },
      [dialog, token],
    ),
  );
  const [message, setMessage] = useState('');
  function reload() {
    setDialog(undefined);
    options.retry();
    list.retry();
  }
  if (!options.data) return <Loading error={options.error} retry={options.retry} />;
  const directories = options.data;
  const { categories, materials, colors } = directories;
  const page = list.data;
  const product = selection.data;
  const issue =
    dialog?.action === 'visibility' && product && !product.isActive
      ? publicationIssue(product, directories)
      : undefined;
  return (
    <div className={styles.stack}>
      <title>Товары — FurnitureStore</title>
      <div className={styles.heading}>
        <div className={styles.inline}>
          <h1 id="admin-products" tabIndex={-1}>
            Товары
          </h1>
          {page && <Badge>{page.totalElements}</Badge>}
        </div>
        <Link to={PATHS.adminNewProduct} className={buttons.button + ' ' + buttons.primary}>
          <Plus aria-hidden="true" size={18} />
          Добавить товар
        </Link>
      </div>
      <form
        className={styles.panel}
        role="search"
        key={search}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          setMessage('');
          void navigate(
            url({
              search: fieldText(form, 'search'),
              categoryId: fieldText(form, 'categoryId'),
              materialId: fieldText(form, 'materialId'),
              colorId: fieldText(form, 'colorId'),
              size: query.size,
            }),
          );
        }}
      >
        <div className={styles.filters}>
          <Input
            type="search"
            label="Поиск по названию"
            placeholder="Например, диван"
            name="search"
            defaultValue={query.search}
          />
          {(
            [
              ['categoryId', 'Категория', categories],
              ['materialId', 'Материал', materials],
              ['colorId', 'Цвет', colors],
            ] as const
          ).map(([field, label, entries]) => (
            <Select key={field} name={field} label={label} defaultValue={query[field] ?? ''}>
              <option value="">Все</option>
              {entries.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {item.isActive ? '' : ' (скрыто)'}
                </option>
              ))}
            </Select>
          ))}
        </div>
        <div className={styles.actions}>
          <Button type="submit">
            <Search size={18} aria-hidden="true" />
            Найти
          </Button>
          <Button
            variant="ghost"
            type="reset"
            onClick={() => {
              setMessage('');
              void navigate(PATHS.adminProducts);
            }}
          >
            Сбросить
          </Button>
        </div>
      </form>
      {message && <Alert variant="success">{message}</Alert>}
      {!page ? (
        <Loading error={list.error} retry={list.retry} />
      ) : !page.content.length ? (
        <EmptyState
          title="Товары не найдены"
          action={<Link to={PATHS.adminProducts}>Показать все товары</Link>}
        />
      ) : (
        <div className={styles.rows}>
          {page.content.map((item) => {
            const category = categories.find((c) => c.id === item.categoryId);
            return (
              <article className={styles.row} key={item.id}>
                <Preview url={item.mainImageUrl} />
                <div className={styles.copy}>
                  <Link to={edit(item.id)}>{item.name}</Link>
                  <p>
                    {category?.name}
                    {category && !category.isActive ? ' (категория скрыта)' : ''}
                  </p>
                </div>
                <span className={styles.price}>{formatPrice(item.basePrice)}</span>
                <Visibility active={item.isActive} />
                <div className={styles.icons}>
                  <Link
                    to={edit(item.id)}
                    title="Редактировать"
                    aria-label={'Редактировать «' + item.name + '»'}
                  >
                    <Pencil size={20} aria-hidden="true" />
                  </Link>
                  <RowActions
                    name={item.name}
                    active={item.isActive}
                    onAction={(action) => {
                      setMessage('');
                      setDialog({ item, action });
                    }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
      {page && (
        <Pagination
          label="Страницы товаров"
          headingId="admin-products"
          page={page.page}
          totalPages={page.totalPages}
          pageUrl={(page) => url({ ...query, page })}
        />
      )}
      {dialog && (
        <RowDialog
          action={dialog.action}
          name={dialog.item.name}
          active={dialog.item.isActive}
          onClose={() => setDialog(undefined)}
          reload={reload}
          pending={!product && !selection.error}
          problem={selection.error?.message ?? issue}
          save={async (req) => {
            if (!product) return;
            const { action } = dialog;
            if (action === 'remove') await adminService.remove(product, req);
            else {
              const { isActive } = product;
              await adminService.change(product, { type: 'visibility', isActive: !isActive }, req);
            }
            setDialog(undefined);
            setMessage(action === 'remove' ? 'Товар удалён.' : 'Доступность товара изменена.');
            if (action === 'remove' && page && page.page > 0 && page.content.length === 1)
              void navigate(url({ ...query, page: page.page - 1 }), { replace: true });
            else list.retry();
          }}
        />
      )}
    </div>
  );
}
