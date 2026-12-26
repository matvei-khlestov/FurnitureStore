import { validOrders, type OrderState } from './orderState';
import { isId, isMoney, isQuantity } from '../cartValidation';
import { isRating } from '../reviewValidation';
import type {
  MockState,
  StoredCartItem,
  StoredCartParameter,
  StoredFavorite,
  StoredReview,
} from './seed';
import {
  isCategoryList,
  isMaterialList,
  isColorList,
  hasProductFields,
  uniqueRows,
} from '../catalogValidation';
import { isProfile } from '../authValidation';
import { hasDates, isRow, isText } from '../validation';

function validLinks(value: unknown, key: string, entries: { id: string }[]) {
  return (
    uniqueRows(value, key) &&
    value.every(
      (link) =>
        Number.isFinite(link.priceModifier) && entries.some((entry) => entry.id === link[key]),
    )
  );
}

type StoredState = Omit<
  MockState,
  | keyof OrderState
  | 'auth'
  | 'seedVersion'
  | 'reviews'
  | 'favorites'
  | 'cartItems'
  | 'cartItemParameters'
> &
  Partial<Record<keyof OrderState, unknown>> & {
    auth?: unknown;
    seedVersion?: number;
    reviews?: unknown;
    favorites?: unknown;
    cartItems?: unknown;
    cartItemParameters?: unknown;
  };

// A damaged review must not invalidate unrelated accounts or catalog edits.
export function readReviews({ reviews, products, users }: StoredState): StoredReview[] {
  if (!Array.isArray(reviews)) return [];
  const ids = new Set<string>();
  const pairs = new Set<string>();
  return reviews.filter((entry: unknown): entry is StoredReview => {
    if (
      !isRow(entry) ||
      typeof entry.id !== 'string' ||
      !/^\d+$/.test(entry.id) ||
      !isRating(entry.rating) ||
      !isText(entry.comment) ||
      !hasDates(entry) ||
      !Number.isFinite(Date.parse(entry.createdAt)) ||
      !Number.isFinite(Date.parse(entry.updatedAt)) ||
      !users.some((user) => user.id === entry.userId) ||
      !products.some((product) => product.id === entry.productId)
    )
      return false;
    const pair = entry.userId + ':' + entry.productId;
    if (ids.has(entry.id) || pairs.has(pair)) return false;
    ids.add(entry.id);
    pairs.add(pair);
    return true;
  });
}

export function readFavorites({ favorites, products, users }: StoredState): StoredFavorite[] {
  if (!Array.isArray(favorites)) return [];
  const ids = new Set<string>();
  const pairs = new Set<string>();
  return favorites.filter((entry: unknown): entry is StoredFavorite => {
    if (
      !isRow(entry) ||
      typeof entry.id !== 'string' ||
      !/^\d+$/.test(entry.id) ||
      typeof entry.createdAt !== 'string' ||
      !Number.isFinite(Date.parse(entry.createdAt)) ||
      !users.some((user) => user.id === entry.userId) ||
      !products.some((product) => product.id === entry.productId)
    )
      return false;
    const pair = entry.userId + ':' + entry.productId;
    if (ids.has(entry.id) || pairs.has(pair)) return false;
    ids.add(entry.id);
    pairs.add(pair);
    return true;
  });
}

// Keep links to temporarily unavailable options so the buyer can repair the selection.
export function readCart({ cartItems, cartItemParameters, users }: StoredState) {
  const ids = new Set<string>();
  const items = Array.isArray(cartItems)
    ? cartItems.filter((row: unknown): row is StoredCartItem => {
        if (
          !isRow(row) ||
          !isId(row.id) ||
          ids.has(row.id) ||
          !users.some((user) => user.id === row.userId) ||
          !isId(row.productId) ||
          !isId(row.materialId) ||
          !isId(row.colorId) ||
          !isQuantity(row.quantity) ||
          !isMoney(row.calculatedPrice) ||
          row.calculatedPrice < 0 ||
          !Number.isSafeInteger(Math.round(row.calculatedPrice * 100) * row.quantity) ||
          !hasDates(row) ||
          !Number.isFinite(Date.parse(row.createdAt)) ||
          !Number.isFinite(Date.parse(row.updatedAt))
        )
          return false;
        ids.add(row.id);
        return true;
      })
    : [];
  const linkIds = new Set<string>();
  const pairs = new Set<string>();
  const parameters = Array.isArray(cartItemParameters)
    ? cartItemParameters.filter((row: unknown): row is StoredCartParameter => {
        if (
          !isRow(row) ||
          !isId(row.id) ||
          linkIds.has(row.id) ||
          !isId(row.cartItemId) ||
          !ids.has(row.cartItemId) ||
          !isId(row.parameterValueId)
        )
          return false;
        const pair = row.cartItemId + ':' + row.parameterValueId;
        if (pairs.has(pair)) return false;
        linkIds.add(row.id);
        pairs.add(pair);
        return true;
      })
    : [];
  return { cartItems: items, cartItemParameters: parameters };
}

function validCart(state: StoredState) {
  if (!Array.isArray(state.cartItems) || !Array.isArray(state.cartItemParameters)) return false;
  const cart = readCart(state);
  return (
    cart.cartItems.length === state.cartItems.length &&
    cart.cartItemParameters.length === state.cartItemParameters.length
  );
}

export function isStoredState(value: unknown): value is StoredState {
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

export function isMockState(value: unknown) {
  return (
    isStoredState(value) &&
    validCart(value) &&
    validOrders(value) &&
    Array.isArray(value.favorites) &&
    readFavorites(value).length === value.favorites.length &&
    Array.isArray(value.reviews) &&
    readReviews(value).length === value.reviews.length
  );
}
