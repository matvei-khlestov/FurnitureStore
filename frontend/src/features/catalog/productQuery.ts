import type { ProductQuery } from '../../types/product.types';
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function normalizeSearch(value = '') {
  return value.trim().replace(/\s+/g, ' ');
}

export function productQuery({
  categoryId,
  materialId,
  colorId,
  search,
  page = 0,
  size = DEFAULT_PAGE_SIZE,
}: ProductQuery = {}) {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  if (categoryId) query.set('categoryId', categoryId);
  if (materialId) query.set('materialId', materialId);
  if (colorId) query.set('colorId', colorId);
  const term = normalizeSearch(search);
  if (term) query.set('search', term);
  return query;
}
