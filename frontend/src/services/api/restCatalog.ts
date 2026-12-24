import type { Product, ProductPrice } from '../../types/product.types';
import type { CatalogServices } from '../catalogServices';
import { DEFAULT_PAGE_SIZE, normalizeSearch } from '../../features/catalog/productQuery';
import {
  isCategory,
  isCategoryList,
  isMaterialList,
  isColorList,
  isProduct,
  isProductPage,
  isProductMaterials,
  isProductColors,
  isProductImages,
  isProductParameters,
  isProductPrice,
} from '../catalogValidation';
import { httpRequest } from './httpClient';

function productPath(id: string) {
  return '/products/' + encodeURIComponent(id);
}

export const restCatalog: CatalogServices = {
  categoryService: {
    async getAll(signal) {
      const categories = await httpRequest('/categories', { signal, validate: isCategoryList });
      return categories.filter((category) => category.isActive);
    },
    getById: (id) => httpRequest('/categories/' + encodeURIComponent(id), { validate: isCategory }),
  },
  materialService: {
    async getAll(signal) {
      const materials = await httpRequest('/materials', { signal, validate: isMaterialList });
      return materials.filter((entry) => entry.isActive);
    },
  },
  colorService: {
    async getAll(signal) {
      const colors = await httpRequest('/colors', { signal, validate: isColorList });
      return colors.filter((entry) => entry.isActive);
    },
  },
  productService: {
    getAll(
      { categoryId, materialId, colorId, search, page = 0, size = DEFAULT_PAGE_SIZE } = {},
      signal,
    ) {
      const query = new URLSearchParams({ page: String(page), size: String(size) });
      if (categoryId) query.set('categoryId', categoryId);
      if (materialId) query.set('materialId', materialId);
      if (colorId) query.set('colorId', colorId);
      const term = normalizeSearch(search);
      if (term) query.set('search', term);
      return httpRequest('/products', { query, signal, validate: isProductPage });
    },
    getById: (id, signal) =>
      httpRequest(productPath(id), {
        signal,
        validate: (value): value is Product => isProduct(value) && value.id === id,
      }),
    getMaterials: (id, signal) =>
      httpRequest(productPath(id) + '/materials', { signal, validate: isProductMaterials }),
    getColors: (id, signal) =>
      httpRequest(productPath(id) + '/colors', { signal, validate: isProductColors }),
    getParameters: (id, signal) =>
      httpRequest(productPath(id) + '/parameters', { signal, validate: isProductParameters }),
    getImages: (id, signal) =>
      httpRequest(productPath(id) + '/images', { signal, validate: isProductImages }),
    calculatePrice: (id, { materialId, colorId, parameterValueIds, quantity }, signal) =>
      httpRequest(productPath(id) + '/calculate-price', {
        method: 'POST',
        signal,
        body: { materialId, colorId, parameterValueIds, quantity },
        validate: (value): value is ProductPrice =>
          isProductPrice(value) && value.productId === id && value.quantity === quantity,
      }),
  },
};
