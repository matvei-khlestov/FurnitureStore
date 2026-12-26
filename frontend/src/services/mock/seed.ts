import type { OrderState } from './orderState';
import type { CartItem } from '../../types/cart.types';
import type { Category, Color, Material, Product } from '../../types/product.types';
import type { ProductReview } from '../../types/review.types';
import type { UserProfile } from '../../types/user.types';
import { addProductImages, createCatalogProducts, createCatalogReviews } from './catalogSeed';
import { createMockAuth, type MockAuthData } from './mockCredentials';

export interface StoredCartItem extends Pick<
  CartItem,
  | 'id'
  | 'productId'
  | 'materialId'
  | 'colorId'
  | 'quantity'
  | 'calculatedPrice'
  | 'createdAt'
  | 'updatedAt'
> {
  userId: string;
}

export interface StoredCartParameter {
  id: string;
  cartItemId: string;
  parameterValueId: string;
}

export interface StoredFavorite {
  id: string;
  userId: string;
  productId: string;
  createdAt: string;
}

export type StoredReview = Omit<ProductReview, 'authorName' | 'isOwn'> & { userId: string };

export type StoredProduct = Omit<
  Product,
  'categoryName' | 'materials' | 'colors' | 'reviewCount' | 'averageRating'
> & {
  materials: { materialId: string; priceModifier: number }[];
  colors: { colorId: string; priceModifier: number }[];
};

export interface MockState extends OrderState {
  seedVersion: number;
  // Mock sequence metadata is not part of the order DTO or its stored rows.
  orderSequences?: Partial<Record<keyof OrderState | 'number', string>>;
  categories: Category[];
  materials: Material[];
  colors: Color[];
  products: StoredProduct[];
  reviews: StoredReview[];
  favorites: StoredFavorite[];
  cartItems: StoredCartItem[];
  cartItemParameters: StoredCartParameter[];
  users: UserProfile[];
  auth: MockAuthData;
}

const TIMESTAMPS = {
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
};

export const SEED_VERSION = 8;
export function addProductDetails(products: StoredProduct[]) {
  const bed = products.find((product) => product.id === '3' && product.categoryId === '3');
  if (
    bed &&
    !bed.parameters.some((parameter) => parameter.name === 'Длина спального места') &&
    !products.some((product) =>
      product.parameters.some(
        (parameter) =>
          parameter.id === '4' ||
          parameter.values.some((value) => value.id === '6' || value.id === '7'),
      ),
    )
  ) {
    bed.parameters.push({
      id: '4',
      name: 'Длина спального места',
      unit: 'см',
      isRequired: true,
      values: [
        { id: '6', value: '190', priceModifier: 0, isDefault: false },
        { id: '7', value: '200', priceModifier: 1800, isDefault: false },
      ],
    });
  }
}

export function createSeed(): MockState {
  const seed: MockState = {
    seedVersion: SEED_VERSION,
    reviews: createCatalogReviews(),
    favorites: [],
    orders: [],
    orderItems: [],
    orderItemParameters: [],
    orderAttachments: [],
    orderStatusHistory: [],
    cartItems: [],
    cartItemParameters: [],
    auth: createMockAuth(),
    users: [
      {
        id: '1',
        firstName: 'Анна',
        lastName: 'Примерова',
        email: 'buyer@example.test',
        phone: null,
        role: 'USER',
        isActive: true,
        ...TIMESTAMPS,
      },
      {
        id: '2',
        firstName: 'Лев',
        lastName: 'Тестов',
        email: 'admin@example.test',
        phone: null,
        role: 'ADMIN',
        isActive: true,
        ...TIMESTAMPS,
      },
    ],
    categories: [
      {
        id: '1',
        name: 'Диваны',
        description: 'Прямые и модульные диваны',
        imageUrl: '/images/products/sofa.svg',
        isActive: true,
      },
      {
        id: '2',
        name: 'Кресла',
        description: 'Мягкие кресла для отдыха',
        imageUrl: '/images/products/armchair.svg',
        isActive: true,
      },
      {
        id: '3',
        name: 'Кровати',
        description: 'Кровати с мягким изголовьем',
        imageUrl: '/images/categories/bed.svg',
        isActive: true,
      },
      {
        id: '4',
        name: 'Столы',
        description: 'Обеденные и рабочие столы',
        imageUrl: '/images/categories/table.svg',
        isActive: true,
      },
      {
        id: '5',
        name: 'Стулья',
        description: 'Стулья на деревянном каркасе',
        imageUrl: '/images/categories/chair.svg',
        isActive: true,
      },
      {
        id: '6',
        name: 'Шкафы',
        description: 'Шкафы для одежды и белья',
        imageUrl: '/images/categories/wardrobe.svg',
        isActive: true,
      },
      {
        id: '7',
        name: 'Комоды',
        description: 'Комоды с выдвижными ящиками',
        imageUrl: '/images/categories/dresser.svg',
        isActive: true,
      },
      {
        id: '8',
        name: 'Стеллажи',
        description: 'Открытые стеллажи для книг и декора',
        imageUrl: '/images/categories/shelving.svg',
        isActive: true,
      },
      {
        id: '9',
        name: 'Тумбы',
        description: 'Тумбы для спальни и гостиной',
        imageUrl: '/images/categories/nightstand.svg',
        isActive: true,
      },
    ],
    materials: [
      { id: '1', name: 'Велюр', description: 'Мягкая ткань с коротким ворсом', isActive: true },
      { id: '2', name: 'Рогожка', description: 'Плотная фактурная ткань', isActive: true },
      { id: '3', name: 'Букле', description: 'Ткань с петельчатой текстурой', isActive: true },
      { id: '4', name: 'Дуб', description: 'Массив дуба', isActive: true },
      { id: '5', name: 'Ясень', description: 'Массив ясеня', isActive: true },
      { id: '6', name: 'МДФ', description: 'Плита с декоративным покрытием', isActive: true },
    ],
    colors: [
      { id: '1', name: 'Песочный', hexCode: '#D6C6B8', isActive: true },
      { id: '2', name: 'Шалфей', hexCode: '#858E78', isActive: true },
      { id: '3', name: 'Графит', hexCode: '#525450', isActive: true },
      { id: '4', name: 'Молочный', hexCode: '#F6F0DF', isActive: true },
      { id: '5', name: 'Орех', hexCode: '#885A3E', isActive: true },
      { id: '6', name: 'Терракотовый', hexCode: '#B76548', isActive: true },
      { id: '7', name: 'Натуральный дуб', hexCode: '#D5AA7D', isActive: true },
    ],
    products: [
      {
        id: '1',
        categoryId: '1',
        name: 'Диван «Линия»',
        description: 'Прямой диван с широкими подлокотниками и двумя съёмными подушками.',
        basePrice: 45000,
        warranty: '18 месяцев',
        isActive: true,
        ...TIMESTAMPS,
        images: [],
        materials: [
          { materialId: '1', priceModifier: 3000 },
          { materialId: '2', priceModifier: 0 },
        ],
        colors: [
          { colorId: '1', priceModifier: 0 },
          { colorId: '3', priceModifier: 1000 },
        ],
        parameters: [
          {
            id: '1',
            name: 'Ширина',
            unit: 'см',
            isRequired: true,
            values: [
              { id: '1', value: '200', priceModifier: 0, isDefault: true },
              { id: '2', value: '240', priceModifier: 5000, isDefault: false },
            ],
          },
          {
            id: '2',
            name: 'Чехол',
            unit: null,
            isRequired: false,
            values: [{ id: '3', value: 'Съёмный', priceModifier: 2000, isDefault: false }],
          },
        ],
      },
      {
        id: '2',
        categoryId: '2',
        name: 'Кресло «Роща»',
        description: 'Кресло с мягкой спинкой на деревянных ножках.',
        basePrice: 23500,
        warranty: '24 месяца',
        isActive: true,
        ...TIMESTAMPS,
        images: [],
        materials: [
          { materialId: '2', priceModifier: 0 },
          { materialId: '3', priceModifier: 1500 },
        ],
        colors: [
          { colorId: '1', priceModifier: 0 },
          { colorId: '2', priceModifier: 500 },
        ],
        parameters: [
          {
            id: '3',
            name: 'Глубина сиденья',
            unit: 'см',
            isRequired: true,
            values: [
              { id: '4', value: '50', priceModifier: -500, isDefault: false },
              { id: '5', value: '55', priceModifier: 0, isDefault: true },
            ],
          },
        ],
      },
      ...createCatalogProducts(),
    ],
  };
  addProductDetails(seed.products);
  addProductImages(seed.products);
  return seed;
}
