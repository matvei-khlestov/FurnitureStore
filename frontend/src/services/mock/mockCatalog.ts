import bed from '/images/categories/bed.svg?inline';
import chair from '/images/categories/chair.svg?inline';
import dresser from '/images/categories/dresser.svg?inline';
import nightstand from '/images/categories/nightstand.svg?inline';
import shelving from '/images/categories/shelving.svg?inline';
import table from '/images/categories/table.svg?inline';
import wardrobe from '/images/categories/wardrobe.svg?inline';
import armchair from '/images/products/armchair.svg?inline';
import sofa from '/images/products/sofa.svg?inline';
import type { Category } from '../../types/product.types';
import { ApiError } from '../api/ApiError';
import type { CatalogServices } from '../catalogServices';
import { mockStore } from './mockStore';

// Keep paths in storage and serve the local sketches inline to avoid SVG reloads in Safari.
const SKETCHES: Record<string, string> = {
  '/images/products/sofa.svg': sofa,
  '/images/products/armchair.svg': armchair,
  '/images/categories/bed.svg': bed,
  '/images/categories/table.svg': table,
  '/images/categories/chair.svg': chair,
  '/images/categories/wardrobe.svg': wardrobe,
  '/images/categories/dresser.svg': dresser,
  '/images/categories/shelving.svg': shelving,
  '/images/categories/nightstand.svg': nightstand,
};

function publicCategory(category: Category): Category {
  const { imageUrl } = category;
  return { ...category, imageUrl: imageUrl ? (SKETCHES[imageUrl] ?? imageUrl) : null };
}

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
    getAll: () =>
      mockStore.read(({ categories }) =>
        categories.filter((entry) => entry.isActive).map(publicCategory),
      ),
    getById: (id) =>
      mockStore.read(({ categories }) => {
        const category = categories.find((entry) => entry.isActive && entry.id === id);
        if (!category) throw notFound('categories/' + id);
        return publicCategory(category);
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
