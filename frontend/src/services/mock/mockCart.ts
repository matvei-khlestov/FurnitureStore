import type { CartItem, CartItemParameter } from '../../types/cart.types';
import type { ProductConfiguration } from '../../types/product.types';
import { cartTotals, DUPLICATE_CONFIGURATION, sameConfiguration } from '../../utils/cart';
import { kopecks, rubles } from '../../utils/money';
import { ApiError } from '../api/ApiError';
import type { CartService } from '../cartService';
import { isQuantity } from '../cartValidation';
import { calculateProductPrice } from './calculateProductPrice';
import { sessionUser } from './mockAuth';
import { getActiveProduct } from './mockCatalog';
import { tokenDigest } from './mockCredentials';
import { mockStore } from './mockStore';
import type { MockState, StoredCartItem } from './seed';

function failure(status: number, code: string, message: string) {
  return new ApiError({ path: '/api/cart', status, code, message });
}

async function request<T>(
  path: string,
  token: string,
  signal: AbortSignal | undefined,
  action: (state: MockState, userId: string) => T,
  skipUnchanged = false,
) {
  try {
    const digest = await tokenDigest(token);
    return await mockStore.update(
      (state) => {
        const user = sessionUser(state, digest);
        if (user.role !== 'USER')
          throw failure(403, 'ACCESS_DENIED', 'Корзина доступна только покупателям.');
        return action(state, user.id);
      },
      signal,
      skipUnchanged,
    );
  } catch (cause) {
    if (signal?.aborted) throw cause;
    if (cause instanceof ApiError)
      throw new ApiError(
        { path, status: cause.status, code: cause.code, message: cause.message },
        cause,
      );
    if (cause instanceof RangeError)
      throw new ApiError(
        { path, status: 422, code: 'INVALID_PRICE', message: cause.message },
        cause,
      );
    throw new ApiError(
      { path, status: 500, code: 'INTERNAL_ERROR', message: 'Не удалось обработать корзину.' },
      cause,
    );
  }
}

function ownedItem(state: MockState, userId: string, id: string) {
  const item = state.cartItems.find((row) => row.id === id && row.userId === userId);
  if (!item) throw failure(404, 'RESOURCE_NOT_FOUND', 'Позиция корзины не найдена.');
  return item;
}

function configuration(state: MockState, item: StoredCartItem): ProductConfiguration {
  const { materialId, colorId, quantity } = item;
  const parameterValueIds = state.cartItemParameters
    .filter((link) => link.cartItemId === item.id)
    .map((link) => link.parameterValueId);
  return { materialId, colorId, quantity, parameterValueIds };
}

function price(state: MockState, productId: string, selection: ProductConfiguration) {
  if (!isQuantity(selection.quantity))
    throw failure(422, 'INVALID_QUANTITY', 'Укажите допустимое целое количество больше нуля.');
  const product = getActiveProduct(state, productId);
  const { unitPrice } = calculateProductPrice(product, selection);
  if (unitPrice >= 10_000_000_000)
    throw failure(422, 'INVALID_PRICE', 'Недопустимая стоимость изделия.');
  return unitPrice;
}

function toItem(state: MockState, row: StoredCartItem, isAvailable: boolean): CartItem {
  const { id, productId, materialId, colorId, quantity, calculatedPrice, createdAt, updatedAt } =
    row;
  const product = state.products.find((item) => item.id === productId);
  const color = state.colors.find((item) => item.id === colorId);
  const material = state.materials.find((item) => item.id === materialId);
  const parameters: CartItemParameter[] = [];
  const selected = new Set(configuration(state, row).parameterValueIds);
  for (const param of product?.parameters ?? []) {
    const option = param.values.find((item) => selected.has(item.id));
    if (option)
      parameters.push({
        parameterId: param.id,
        parameterValueId: option.id,
        name: param.name,
        value: option.value,
        unit: param.unit,
        priceModifier: option.priceModifier,
      });
  }
  return {
    id,
    productId,
    materialId,
    colorId,
    quantity,
    calculatedPrice,
    createdAt,
    updatedAt,
    productName: product?.name ?? 'Изделие недоступно',
    imageUrl: product?.images.find((image) => image.isMain)?.imageUrl ?? null,
    materialName: material?.name ?? 'Материал недоступен',
    colorName: color?.name ?? 'Цвет недоступен',
    colorHexCode: color?.hexCode ?? null,
    isAvailable,
    totalPrice: rubles(kopecks(calculatedPrice) * quantity),
    parameters,
  };
}

function nextId(rows: { id: string }[]) {
  return rows.reduce((max, row) => (BigInt(row.id) > max ? BigInt(row.id) : max), 0n) + 1n;
}

function save(
  state: MockState,
  userId: string,
  productId: string,
  selection: ProductConfiguration,
  existing?: StoredCartItem,
) {
  const calculatedPrice = price(state, productId, selection);
  const duplicate = state.cartItems.some(
    (item) =>
      item.id !== existing?.id &&
      item.userId === userId &&
      item.productId === productId &&
      sameConfiguration(configuration(state, item), selection),
  );
  if (duplicate) throw failure(409, 'VALIDATION_ERROR', DUPLICATE_CONFIGURATION);
  const { materialId, colorId, quantity, parameterValueIds } = selection;
  const now = new Date().toISOString();
  const row: StoredCartItem = {
    id: existing?.id ?? String(nextId(state.cartItems)),
    userId,
    productId,
    materialId,
    colorId,
    quantity,
    calculatedPrice,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  if (existing) state.cartItems[state.cartItems.indexOf(existing)] = row;
  else state.cartItems.unshift(row);
  const selected = new Set(parameterValueIds);
  let linkId = nextId(state.cartItemParameters);
  state.cartItemParameters = state.cartItemParameters.filter(
    (link) => link.cartItemId !== row.id || selected.delete(link.parameterValueId),
  );
  for (const parameterValueId of selected)
    state.cartItemParameters.push({ id: String(linkId++), cartItemId: row.id, parameterValueId });
  const result = toItem(state, row, true);
  // Reject an overflowing basket before the draft is written.
  cartTotals(
    state.cartItems
      .filter((item) => item.userId === userId)
      .map((item) => toItem(state, item, true)),
  );
  return result;
}

export function currentCartItem(state: MockState, userId: string, id: string) {
  const row = ownedItem(state, userId, id);
  const calculatedPrice = price(state, row.productId, configuration(state, row));
  return toItem(state, { ...row, calculatedPrice }, true);
}

export function removeCartItems(state: MockState, ids: Set<string>) {
  state.cartItems = state.cartItems.filter((item) => !ids.has(item.id));
  state.cartItemParameters = state.cartItemParameters.filter((link) => !ids.has(link.cartItemId));
}

export const mockCart: CartService = {
  async get(token, signal, onPricesChanged) {
    let changed = false;
    const cart = await request(
      '/api/cart',
      token,
      signal,
      (state, userId) => {
        const items = state.cartItems
          .filter((item) => item.userId === userId)
          .map((row) => {
            try {
              const current = price(state, row.productId, configuration(state, row));
              if (current !== row.calculatedPrice) {
                row.calculatedPrice = current;
                row.updatedAt = new Date().toISOString();
                changed = true;
              }
            } catch (error) {
              if (error instanceof ApiError && (error.status === 404 || error.status === 422))
                return toItem(state, row, false);
              throw error;
            }
            return toItem(state, row, true);
          });
        return cartTotals(items);
      },
      true,
    );
    if (changed && !signal?.aborted) onPricesChanged?.();
    return cart;
  },
  add: (data, token, signal) =>
    request('/api/cart/items', token, signal, (state, userId) =>
      save(state, userId, data.productId, data),
    ),
  update: (id, data, token, signal) =>
    request('/api/cart/items/' + id, token, signal, (state, userId) => {
      const row = ownedItem(state, userId, id);
      if (!('materialId' in data) && ('colorId' in data || 'parameterValueIds' in data))
        throw failure(422, 'VALIDATION_ERROR', 'Проверьте конфигурацию изделия.');
      const selection =
        'materialId' in data ? data : { ...configuration(state, row), quantity: data.quantity };
      return save(state, userId, row.productId, selection, row);
    }),
  remove: (id, token, signal) =>
    request('/api/cart/items/' + id, token, signal, (state, userId) => {
      ownedItem(state, userId, id);
      removeCartItems(state, new Set([id]));
    }),
  clear: (token, signal) =>
    request('/api/cart', token, signal, (state, userId) => {
      removeCartItems(
        state,
        new Set(state.cartItems.filter((item) => item.userId === userId).map((item) => item.id)),
      );
    }),
};
