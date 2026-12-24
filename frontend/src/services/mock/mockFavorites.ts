import type { FavoriteItem } from '../../types/favorite.types';
import { ApiError } from '../api/ApiError';
import type { FavoriteService } from '../favoriteService';
import { sessionUser } from './mockAuth';
import { productSummary } from './mockCatalog';
import { tokenDigest } from './mockCredentials';
import { mockStore } from './mockStore';
import type { MockState, StoredFavorite, StoredProduct } from './seed';

function availableProduct({ products, categories }: MockState, id: string) {
  const product = products.find((item) => item.id === id && item.isActive);
  return product && categories.some((item) => item.id === product.categoryId && item.isActive)
    ? product
    : undefined;
}

function favoriteItem(
  state: MockState,
  { id, createdAt }: StoredFavorite,
  product: StoredProduct,
): FavoriteItem {
  return { id, createdAt, product: productSummary(state, product) };
}

async function request<T>(
  method: 'GET' | 'POST' | 'DELETE',
  token: string,
  signal: AbortSignal | undefined,
  action: (state: MockState, userId: string, path: string) => T,
  productId?: string,
) {
  const path = '/api/favorites' + (method === 'DELETE' ? '/' + productId : '');
  try {
    const digest = await tokenDigest(token);
    const run = (state: MockState) => {
      const user = sessionUser(state, digest);
      if (user.role !== 'USER') {
        throw new ApiError({
          path,
          status: 403,
          code: 'ACCESS_DENIED',
          message: 'Избранное доступно только покупателям.',
        });
      }
      return action(state, user.id, path);
    };
    return await (method === 'GET' ? mockStore.read(run, signal) : mockStore.update(run, signal));
  } catch (cause) {
    if (signal?.aborted) throw cause;
    if (cause instanceof ApiError) {
      if (cause.path === path) throw cause;
      throw new ApiError(
        { path, status: cause.status, code: cause.code, message: cause.message },
        cause,
      );
    }
    throw new ApiError(
      { path, status: 500, code: 'INTERNAL_ERROR', message: 'Не удалось обработать избранное.' },
      cause,
    );
  }
}

export const mockFavorites: FavoriteService = {
  getAll: (token, signal) =>
    request('GET', token, signal, (state, userId) =>
      state.favorites.flatMap((item) => {
        if (item.userId !== userId) return [];
        const product = availableProduct(state, item.productId);
        return product ? [favoriteItem(state, item, product)] : [];
      }),
    ),
  add: ({ productId }, token, signal) =>
    request('POST', token, signal, (state, userId, path) => {
      const product = availableProduct(state, productId);
      if (!product) {
        if (!state.products.some((item) => item.id === productId))
          throw new ApiError({
            path,
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            message: 'Изделие не найдено.',
          });
        throw new ApiError({
          path,
          status: 422,
          code: 'PRODUCT_NOT_AVAILABLE',
          message: 'Изделие временно недоступно.',
        });
      }
      if (state.favorites.some((item) => item.userId === userId && item.productId === productId))
        throw new ApiError({
          path,
          status: 409,
          code: 'FAVORITE_ALREADY_EXISTS',
          message: 'Изделие уже в избранном.',
        });
      const lastId = state.favorites.reduce(
        (max, item) => (BigInt(item.id) > max ? BigInt(item.id) : max),
        0n,
      );
      const item = {
        id: String(lastId + 1n),
        productId,
        userId,
        createdAt: new Date().toISOString(),
      };
      state.favorites.unshift(item);
      return favoriteItem(state, item, product);
    }),
  remove: (productId, token, signal) =>
    request(
      'DELETE',
      token,
      signal,
      (state, userId, path) => {
        const index = state.favorites.findIndex(
          (item) => item.userId === userId && item.productId === productId,
        );
        if (index < 0)
          throw new ApiError({
            path,
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            message: 'Изделие не найдено в избранном.',
          });
        state.favorites.splice(index, 1);
      },
      productId,
    ),
};
