import { USE_MOCK_API } from '../config/env';
import type { Page } from '../types/api.types';
import type {
  Category,
  Color,
  Material,
  Product,
  ProductImage,
  ProductParameter,
  ParameterValue,
  ProductQuery,
  ProductSummary,
} from '../types/product.types';
import { restAdmin } from './api/restAdmin';
import { mockAdmin } from './mock/mockAdmin';

export type Directory = 'categories' | 'materials' | 'colors';
export type Entry = Category | Color | Material;
export type EntryData = Omit<Category, 'id'> | Omit<Material, 'id'> | Omit<Color, 'id'>;
export type EntryChange =
  | { type: 'save'; original?: Entry; data: EntryData; file?: File }
  | { type: 'visibility'; original: Entry; isActive: boolean }
  | { type: 'remove'; original: Entry };
export type ProductData = Pick<
  Product,
  'name' | 'description' | 'basePrice' | 'categoryId' | 'warranty' | 'isActive'
>;
export type ParameterData = Omit<ProductParameter, 'id' | 'values'>;
export type ValueData = Omit<ParameterValue, 'id'>;
export type ImageData = Pick<ProductImage, 'isMain' | 'displayOrder'>;
export type ProductChange =
  | { type: 'details'; data: ProductData }
  | { type: 'visibility'; isActive: boolean }
  | { type: 'materials'; materials: { materialId: string; priceModifier: number }[] }
  | { type: 'colors'; colors: { colorId: string; priceModifier: number }[] }
  | { type: 'addImage'; file: File; data: ImageData }
  | { type: 'image'; id: string; data: ImageData }
  | { type: 'removeImage'; id: string }
  | { type: 'parameter'; id?: string; data: ParameterData }
  | { type: 'removeParameter'; id: string }
  | { type: 'value'; parameterId: string; id?: string; data: ValueData }
  | { type: 'removeValue'; parameterId: string; id: string };
export interface AdminRequest {
  token: string;
  signal?: AbortSignal;
}
export interface AdminService {
  entries(kind: Directory, request: AdminRequest): Promise<Entry[]>;
  entry(kind: Directory, id: string, request: AdminRequest): Promise<Entry>;
  changeEntry(kind: Directory, change: EntryChange, request: AdminRequest): Promise<void>;
  products(query: ProductQuery, request: AdminRequest): Promise<Page<ProductSummary>>;
  product(id: string, request: AdminRequest): Promise<Product>;
  create(data: ProductData, request: AdminRequest): Promise<Product>;
  change(original: Product, change: ProductChange, request: AdminRequest): Promise<Product>;
  remove(original: Product, request: AdminRequest): Promise<void>;
}

export const adminService: AdminService = USE_MOCK_API ? mockAdmin : restAdmin;

export async function loadDirectories(request: AdminRequest) {
  const [categories, materials, colors] = await Promise.all([
    adminService.entries('categories', request),
    adminService.entries('materials', request),
    adminService.entries('colors', request),
  ]);
  return { categories, materials, colors };
}
export type Directories = Awaited<ReturnType<typeof loadDirectories>>;
