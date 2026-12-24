import { createContext } from 'react';
import type { FavoriteItem } from '../types/favorite.types';
import type { Product } from '../types/product.types';

export interface FavoritesContextValue {
  items: readonly FavoriteItem[];
  count: number;
  loading: boolean;
  error: string | null;
  notice: string | null;
  dismissNotice(): void;
  isFavorite(productId: string): boolean;
  isPending(productId: string): boolean;
  add(productId: string): Promise<void>;
  remove(productId: string): Promise<void>;
  toggle(productId: string): Promise<void>;
  syncRating(product: Product): void;
  reload(): void;
}

export const FavoritesContext = createContext<FavoritesContextValue | null>(null);
