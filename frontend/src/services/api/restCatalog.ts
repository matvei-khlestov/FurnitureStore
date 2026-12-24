import type { CatalogServices } from '../catalogServices';
import { DEFAULT_PAGE_SIZE, normalizeSearch } from '../../features/catalog/productQuery';
import {
  isCategory,
  isCategoryList,
  isMaterialList,
  isColorList,
  isProduct,
  isProductPage,
} from '../catalogValidation';
import { httpRequest } from './httpClient';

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
    getById: (id) => httpRequest('/products/' + encodeURIComponent(id), { validate: isProduct }),
  },
};
