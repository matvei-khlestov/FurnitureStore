import type { MockState } from './seed';
import {
  isCategoryList,
  isMaterialList,
  isColorList,
  hasProductFields,
  isRow,
  uniqueRows,
  hasDates,
  isText,
} from '../catalogValidation';

function validLinks(value: unknown, key: string, entries: { id: string }[]) {
  return (
    uniqueRows(value, key) &&
    value.every(
      (link) =>
        Number.isFinite(link.priceModifier) && entries.some((entry) => entry.id === link[key]),
    )
  );
}

export function isMockState(value: unknown): value is MockState {
  if (!isRow(value)) return false;
  const { categories, materials, colors, users, products } = value;
  return (
    isCategoryList(categories) &&
    isMaterialList(materials) &&
    isColorList(colors) &&
    uniqueRows(users) &&
    new Set(users.map((user) => user.email)).size === users.length &&
    users.every(
      (user) =>
        hasDates(user) &&
        typeof user.firstName === 'string' &&
        typeof user.lastName === 'string' &&
        typeof user.email === 'string' &&
        isText(user.phone) &&
        typeof user.isActive === 'boolean' &&
        (user.role === 'USER' || user.role === 'ADMIN'),
    ) &&
    uniqueRows(products) &&
    products.every(
      (product) =>
        hasProductFields(product) &&
        categories.some((category) => category.id === product.categoryId) &&
        validLinks(product.materials, 'materialId', materials) &&
        validLinks(product.colors, 'colorId', colors),
    )
  );
}
