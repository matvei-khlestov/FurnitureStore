import { USE_MOCK_API } from '../config/env';
import type { AddFavoriteRequest, FavoriteItem } from '../types/favorite.types';
import { restFavorites } from './api/restFavorites';
import { mockFavorites } from './mock/mockFavorites';

export interface FavoriteService {
  getAll(token: string, signal?: AbortSignal): Promise<FavoriteItem[]>;
  add(data: AddFavoriteRequest, token: string, signal?: AbortSignal): Promise<FavoriteItem>;
  remove(productId: string, token: string, signal?: AbortSignal): Promise<void>;
}

export const favoriteService: FavoriteService = USE_MOCK_API ? mockFavorites : restFavorites;
