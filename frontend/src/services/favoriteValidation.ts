import type { FavoriteItem } from '../types/favorite.types';
import { isProductSummary, uniqueRows } from './catalogValidation';
import { isRow } from './validation';

export function isFavoriteItem(value: unknown): value is FavoriteItem {
  return (
    isRow(value) &&
    typeof value.id === 'string' &&
    /^\d+$/.test(value.id) &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    isProductSummary(value.product)
  );
}

export function isFavoriteList(value: unknown): value is FavoriteItem[] {
  if (!uniqueRows(value)) return false;
  const ids = new Set<string>();
  return value.every((entry) => {
    if (!isFavoriteItem(entry) || ids.has(entry.product.id)) return false;
    ids.add(entry.product.id);
    return true;
  });
}
