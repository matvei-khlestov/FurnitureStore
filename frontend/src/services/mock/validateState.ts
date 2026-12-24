import type { MockState } from './seed';
import {
  isCategoryList,
  isMaterialList,
  isColorList,
  hasProductFields,
  uniqueRows,
} from '../catalogValidation';
import { isProfile } from '../authValidation';
import { isRow } from '../validation';

function validLinks(value: unknown, key: string, entries: { id: string }[]) {
  return (
    uniqueRows(value, key) &&
    value.every(
      (link) =>
        Number.isFinite(link.priceModifier) && entries.some((entry) => entry.id === link[key]),
    )
  );
}

type StoredState = Omit<MockState, 'auth' | 'seedVersion'> & {
  auth?: unknown;
  seedVersion?: number;
};

export function isMockState(value: unknown): value is StoredState {
  if (!isRow(value)) return false;
  const { categories, materials, colors, users, products } = value;
  return (
    (value.seedVersion === undefined || Number.isInteger(value.seedVersion)) &&
    isCategoryList(categories) &&
    isMaterialList(materials) &&
    isColorList(colors) &&
    uniqueRows(users) &&
    new Set(users.map((user) => user.email)).size === users.length &&
    users.every(isProfile) &&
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
