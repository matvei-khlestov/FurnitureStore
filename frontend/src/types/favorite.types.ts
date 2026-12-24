import type { ProductSummary } from './product.types';

export interface FavoriteItem {
  id: string;
  product: ProductSummary;
  createdAt: string;
}

export interface AddFavoriteRequest {
  productId: string;
}
