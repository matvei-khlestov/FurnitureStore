import { generatePath, matchPath } from 'react-router-dom';
import { PATHS } from '../../router/paths';
import type { ProductQuery } from '../../types/product.types';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, normalizeSearch } from './productQuery';

export function readNumber(value: string | null, fallback: number, max: number) {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const number = Number(value);
  return number > 0 && number <= max ? number : fallback;
}

export function readCatalogQuery(pathname: string, search: string): ProductQuery {
  const match = matchPath(PATHS.category, pathname);
  if (!match && !matchPath(PATHS.catalog, pathname)) return {};
  const params = new URLSearchParams(search);
  return {
    categoryId: match?.params.categoryId || params.get('categoryId') || undefined,
    search: normalizeSearch(params.get('search') ?? '') || undefined,
    materialId: params.get('materialId') || undefined,
    colorId: params.get('colorId') || undefined,
    page: readNumber(params.get('page'), 0, 2147483647),
    size: readNumber(params.get('size'), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  };
}

export function catalogUrl(query: ProductQuery) {
  const path =
    query.categoryId && /^\d+$/.test(query.categoryId)
      ? generatePath(PATHS.category, { categoryId: query.categoryId })
      : PATHS.catalog;
  const params = new URLSearchParams();
  const search = normalizeSearch(query.search);
  if (search) params.set('search', search);
  if (query.materialId) params.set('materialId', query.materialId);
  if (query.colorId) params.set('colorId', query.colorId);
  if (query.page) params.set('page', String(query.page));
  if (query.size && query.size !== DEFAULT_PAGE_SIZE) params.set('size', String(query.size));
  return params.size ? path + '?' + params : path;
}
