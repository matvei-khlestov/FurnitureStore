import { USE_MOCK_API } from '../config/env';
import type { Category, Color, Material, Product } from '../types/product.types';
import { restCatalog } from './api/restCatalog';
import { mockCatalog } from './mock/mockCatalog';

export interface CatalogServices {
  categoryService: {
    getAll(): Promise<Category[]>;
    getById(id: string): Promise<Category>;
  };
  materialService: { getAll(): Promise<Material[]> };
  colorService: { getAll(): Promise<Color[]> };
  productService: { getById(id: string): Promise<Product> };
}

export const { categoryService, materialService, colorService, productService } = USE_MOCK_API
  ? mockCatalog
  : restCatalog;
