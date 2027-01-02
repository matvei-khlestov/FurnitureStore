import { USE_MOCK_API } from '../config/env';
import type { Page } from '../types/api.types';
import type {
  Category,
  Color,
  Material,
  Product,
  ProductQuery,
  ProductConfiguration,
  ProductPrice,
  ProductSummary,
} from '../types/product.types';
import { restCatalog } from './api/restCatalog';
import { mockCatalog } from './mock/mockCatalog';

export type CatalogSection = 'products' | 'categories' | 'materials' | 'colors';
export type CatalogListener = (changed: CatalogSection[]) => void;

export interface CatalogServices {
  watchCatalog?(refresh: CatalogListener): () => void;
  categoryService: {
    getAll(signal?: AbortSignal): Promise<Category[]>;
    getById(id: string): Promise<Category>;
  };
  materialService: { getAll(signal?: AbortSignal): Promise<Material[]> };
  colorService: { getAll(signal?: AbortSignal): Promise<Color[]> };
  productService: {
    getAll(query?: ProductQuery, signal?: AbortSignal): Promise<Page<ProductSummary>>;
    getById(id: string, signal?: AbortSignal): Promise<Product>;
    getMaterials(id: string, signal?: AbortSignal): Promise<Product['materials']>;
    getColors(id: string, signal?: AbortSignal): Promise<Product['colors']>;
    getParameters(id: string, signal?: AbortSignal): Promise<Product['parameters']>;
    getImages(id: string, signal?: AbortSignal): Promise<Product['images']>;
    calculatePrice(
      id: string,
      configuration: ProductConfiguration,
      signal?: AbortSignal,
    ): Promise<ProductPrice>;
  };
}

export const { watchCatalog, categoryService, materialService, colorService, productService } =
  USE_MOCK_API ? mockCatalog : restCatalog;

export function isStoredCatalogImage(url: string) {
  return USE_MOCK_API && url.startsWith('idb:');
}
