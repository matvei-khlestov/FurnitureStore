import type { FavoriteItem } from '../../types/favorite.types';
import type { FavoriteService } from '../favoriteService';
import { isFavoriteItem, isFavoriteList } from '../favoriteValidation';
import { httpRequest } from './httpClient';

export const restFavorites: FavoriteService = {
  getAll: (token, signal) => httpRequest('/favorites', { token, signal, validate: isFavoriteList }),
  add: ({ productId }, token, signal) =>
    httpRequest('/favorites', {
      method: 'POST',
      token,
      signal,
      body: { productId },
      validate: (value): value is FavoriteItem =>
        isFavoriteItem(value) && value.product.id === productId,
    }),
  async remove(productId, token, signal) {
    await httpRequest('/favorites/' + encodeURIComponent(productId), {
      method: 'DELETE',
      token,
      signal,
      validate: (value): value is undefined => value === undefined,
    });
  },
};
