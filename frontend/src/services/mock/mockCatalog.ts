import { ApiError } from '../api/ApiError';
import type { CatalogServices } from '../catalogServices';
import { mockStore } from './mockStore';

function notFound(path: string) {
  return new ApiError({
    status: 404,
    code: 'RESOURCE_NOT_FOUND',
    message: 'Запрошенный ресурс не найден.',
    path: '/api/' + path,
  });
}

export const mockCatalog: CatalogServices = {
  categoryService: {
    getAll: () => mockStore.read(({ categories }) => categories.filter((entry) => entry.isActive)),
    getById: (id) =>
      mockStore.read(({ categories }) => {
        const category = categories.find((entry) => entry.isActive && entry.id === id);
        if (!category) throw notFound('categories/' + id);
        return category;
      }),
  },
  materialService: {
    getAll: () => mockStore.read(({ materials }) => materials.filter((entry) => entry.isActive)),
  },
  colorService: {
    getAll: () => mockStore.read(({ colors }) => colors.filter((entry) => entry.isActive)),
  },
  productService: {
    getById: (id) =>
      mockStore.read(({ products, categories, materials, colors }) => {
        const product = products.find((entry) => entry.isActive && entry.id === id);
        const category = categories.find(
          (entry) => entry.isActive && entry.id === product?.categoryId,
        );
        if (!product || !category) throw notFound('products/' + id);

        return {
          ...product,
          categoryName: category.name,
          averageRating: 0,
          reviewCount: 0,
          images: product.images.toSorted((a, b) => a.displayOrder - b.displayOrder),
          materials: product.materials.flatMap(({ materialId, priceModifier }) => {
            const item = materials.find((entry) => entry.isActive && entry.id === materialId);
            return item
              ? [{ id: item.id, name: item.name, description: item.description, priceModifier }]
              : [];
          }),
          colors: product.colors.flatMap(({ colorId, priceModifier }) => {
            const item = colors.find((entry) => entry.isActive && entry.id === colorId);
            return item
              ? [{ id: item.id, name: item.name, hexCode: item.hexCode, priceModifier }]
              : [];
          }),
        };
      }),
  },
};
