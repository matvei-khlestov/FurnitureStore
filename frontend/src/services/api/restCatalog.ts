import type { CatalogServices } from '../catalogServices';
import {
  isCategory,
  isCategoryList,
  isMaterialList,
  isColorList,
  isProduct,
} from '../catalogValidation';
import { httpRequest } from './httpClient';

export const restCatalog: CatalogServices = {
  categoryService: {
    async getAll() {
      const categories = await httpRequest('/categories', { validate: isCategoryList });
      return categories.filter((category) => category.isActive);
    },
    getById: (id) => httpRequest('/categories/' + encodeURIComponent(id), { validate: isCategory }),
  },
  materialService: { getAll: () => httpRequest('/materials', { validate: isMaterialList }) },
  colorService: { getAll: () => httpRequest('/colors', { validate: isColorList }) },
  productService: {
    getById: (id) => httpRequest('/products/' + encodeURIComponent(id), { validate: isProduct }),
  },
};
