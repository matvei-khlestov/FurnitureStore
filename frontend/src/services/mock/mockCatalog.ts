import bed from '/images/categories/bed.svg?inline';
import chair from '/images/categories/chair.svg?inline';
import dresser from '/images/categories/dresser.svg?inline';
import nightstand from '/images/categories/nightstand.svg?inline';
import shelving from '/images/categories/shelving.svg?inline';
import table from '/images/categories/table.svg?inline';
import wardrobe from '/images/categories/wardrobe.svg?inline';
import armchair from '/images/products/armchair.svg?inline';
import sofa from '/images/products/sofa.svg?inline';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  normalizeSearch,
} from '../../features/catalog/productQuery';
import type { Category, Product, ProductQuery, ProductSummary } from '../../types/product.types';
import { ApiError } from '../api/ApiError';
import type { CatalogServices } from '../catalogServices';
import { calculateProductPrice } from './calculateProductPrice';
import { mockStore } from './mockStore';
import type { MockState, StoredReview } from './seed';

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

async function readCatalog<T>(path: string, select: (state: MockState) => T, signal?: AbortSignal) {
  try {
    return await mockStore.read(select, signal);
  } catch (cause) {
    if (signal?.aborted || cause instanceof ApiError) throw cause;
    throw new ApiError(
      {
        path: '/api/' + path,
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'Не удалось прочитать данные каталога.',
      },
      cause,
    );
  }
}

function getRating(reviews: StoredReview[], id: string) {
  const entries = reviews.filter((entry) => entry.productId === id);
  const total = entries.reduce((sum, entry) => sum + entry.rating, 0);
  return {
    reviewCount: entries.length,
    averageRating: entries.length ? total / entries.length : 0,
  };
}

export function productSummary(
  state: MockState,
  item: MockState['products'][number],
): ProductSummary {
  const url = item.images.find((image) => image.isMain)?.imageUrl;
  return {
    id: item.id,
    name: item.name,
    categoryId: item.categoryId,
    basePrice: item.basePrice,
    isActive: item.isActive,
    mainImageUrl: url ?? null,
    ...getRating(state.reviews, item.id),
  };
}

export function getProducts(
  state: MockState,
  { categoryId, materialId, colorId, search, page = 0, size = DEFAULT_PAGE_SIZE }: ProductQuery,
  admin = false,
) {
  if (
    !Number.isSafeInteger(page) ||
    page < 0 ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > MAX_PAGE_SIZE
  ) {
    throw new ApiError({
      path: admin ? '/api/admin/products' : '/api/products',
      code: 'VALIDATION_ERROR',
      status: 400,
      message: 'Некорректные параметры страницы.',
    });
  }
  const term = normalizeSearch(search).toLocaleLowerCase('ru');
  const matches = state.products.filter(
    (item) =>
      (!categoryId || item.categoryId === categoryId) &&
      (admin
        ? (!materialId || item.materials.some((link) => link.materialId === materialId)) &&
          (!colorId || item.colors.some((link) => link.colorId === colorId))
        : availableProduct(state, item, materialId, colorId)) &&
      (!term || normalizeSearch(item.name).toLocaleLowerCase('ru').includes(term)),
  );
  const content = matches
    .slice(page * size, (page + 1) * size)
    .map((item) => productSummary(state, item));
  return {
    content,
    page,
    size,
    totalElements: matches.length,
    totalPages: Math.ceil(matches.length / size),
  };
}

export function availableProduct(
  state: MockState,
  item: MockState['products'][number],
  materialId?: string,
  colorId?: string,
) {
  return (
    item.isActive &&
    state.categories.some((c) => c.isActive && c.id === item.categoryId) &&
    item.materials.some(
      (link) =>
        (!materialId || link.materialId === materialId) &&
        state.materials.some((m) => m.id === link.materialId && m.isActive),
    ) &&
    item.colors.some(
      (link) =>
        (!colorId || link.colorId === colorId) &&
        state.colors.some((c) => c.id === link.colorId && c.isActive),
    ) &&
    item.parameters.every((parameter) => !parameter.isRequired || parameter.values.length > 0)
  );
}

export function requireActiveProduct(state: MockState, id: string) {
  const product = state.products.find((entry) => entry.id === id);
  if (!product || !availableProduct(state, product)) throw notFound('products/' + id);
  return product;
}

export function getActiveProduct(state: MockState, id: string): Product {
  const product = requireActiveProduct(state, id);
  return productDetails(state, product);
}

export function productDetails(
  state: MockState,
  product: MockState['products'][number],
  admin = false,
): Product {
  const { materials, colors, reviews } = state;
  const { id } = product;
  const category = state.categories.find((item) => item.id === product.categoryId);
  if (!category) throw notFound('categories/' + product.categoryId);
  return {
    ...product,
    categoryName: category.name,
    ...getRating(reviews, id),
    images: product.images.toSorted((a, b) => a.displayOrder - b.displayOrder),
    materials: product.materials.flatMap(({ materialId, priceModifier }) => {
      const item = materials.find((entry) => (admin || entry.isActive) && entry.id === materialId);
      return item
        ? [{ id: item.id, name: item.name, description: item.description, priceModifier }]
        : [];
    }),
    colors: product.colors.flatMap(({ colorId, priceModifier }) => {
      const item = colors.find((entry) => (admin || entry.isActive) && entry.id === colorId);
      return item ? [{ id: item.id, name: item.name, hexCode: item.hexCode, priceModifier }] : [];
    }),
  };
}

function readProduct(id: string, signal?: AbortSignal) {
  return readCatalog('products/' + id, (state) => getActiveProduct(state, id), signal);
}

export const mockCatalog: CatalogServices = {
  watchCatalog: mockStore.watchCatalog,
  categoryService: {
    getAll: (signal) =>
      readCatalog(
        'categories',
        ({ categories }) => categories.filter((entry) => entry.isActive).map(publicCategory),
        signal,
      ),
    getById: (id) =>
      readCatalog('categories/' + id, ({ categories }) => {
        const category = categories.find((entry) => entry.isActive && entry.id === id);
        if (!category) throw notFound('categories/' + id);
        return publicCategory(category);
      }),
  },
  materialService: {
    getAll: (signal) =>
      readCatalog(
        'materials',
        ({ materials }) => materials.filter((entry) => entry.isActive),
        signal,
      ),
  },
  colorService: {
    getAll: (signal) =>
      readCatalog('colors', ({ colors }) => colors.filter((entry) => entry.isActive), signal),
  },
  productService: {
    getAll: (query = {}, signal) =>
      readCatalog('products', (state) => getProducts(state, query), signal),

    getById: readProduct,
    getMaterials: async (id, signal) => (await readProduct(id, signal)).materials,
    getColors: async (id, signal) => (await readProduct(id, signal)).colors,
    getImages: async (id, signal) => (await readProduct(id, signal)).images,
    getParameters: async (id, signal) => (await readProduct(id, signal)).parameters,
    calculatePrice: (id, configuration, signal) =>
      readCatalog(
        'products/' + id + '/calculate-price',
        (state) => calculateProductPrice(getActiveProduct(state, id), configuration),
        signal,
      ),
  },
};
