import type { CartItem } from '../../types/cart.types';
import type { ProductConfiguration } from '../../types/product.types';
import type { CartService } from '../cartService';
import { isCart, isCartItem } from '../cartValidation';
import { httpRequest } from './httpClient';

function itemPath(id: string) {
  return '/cart/items/' + encodeURIComponent(id);
}

function configuration({ materialId, colorId, parameterValueIds, quantity }: ProductConfiguration) {
  return { materialId, colorId, parameterValueIds, quantity };
}

async function discard(path: string, token: string, signal?: AbortSignal) {
  await httpRequest(path, {
    method: 'DELETE',
    token,
    signal,
    validate: (data): data is undefined => data === undefined,
  });
}

export const restCart: CartService = {
  get: (token, signal) => httpRequest('/cart', { token, signal, validate: isCart }),
  add: (data, token, signal) =>
    httpRequest('/cart/items', {
      method: 'POST',
      token,
      signal,
      body: { productId: data.productId, ...configuration(data) },
      validate: (value): value is CartItem =>
        isCartItem(value) && value.productId === data.productId,
    }),
  update: (id, data, token, signal) =>
    httpRequest(itemPath(id), {
      method: 'PATCH',
      token,
      signal,
      body: 'materialId' in data ? configuration(data) : { quantity: data.quantity },
      validate: (value): value is CartItem =>
        isCartItem(value) && value.id === id && value.quantity === data.quantity,
    }),
  remove: (id, token, signal) => discard(itemPath(id), token, signal),
  clear: (token, signal) => discard('/cart', token, signal),
};
