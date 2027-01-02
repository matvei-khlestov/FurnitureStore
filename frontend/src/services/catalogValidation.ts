import { type Row, isRow, isText, hasDates } from './validation';
import type { Page } from '../types/api.types';
import type {
  Category,
  Color,
  Material,
  Product,
  ProductPrice,
  ProductSummary,
} from '../types/product.types';
import { MAX_PAGE_SIZE } from '../features/catalog/productQuery';

function rows(value: unknown): value is Row[] {
  return Array.isArray(value) && value.every(isRow);
}

export function uniqueRows(value: unknown, key = 'id'): value is Row[] {
  return (
    rows(value) &&
    value.every((item) => typeof item[key] === 'string' && /^\d+$/.test(item[key])) &&
    new Set(value.map((item) => item[key])).size === value.length
  );
}

function isEntry(item: Row) {
  return typeof item.name === 'string' && typeof item.isActive === 'boolean';
}

export function isParameterValues(
  value: unknown,
): value is Product['parameters'][number]['values'] {
  return (
    uniqueRows(value) &&
    value.filter((option) => option.isDefault).length <= 1 &&
    value.every(
      (option) =>
        typeof option.value === 'string' &&
        typeof option.isDefault === 'boolean' &&
        Number.isFinite(option.priceModifier),
    )
  );
}
export function isProductParameters(value: unknown): value is Product['parameters'] {
  return (
    uniqueRows(value) &&
    value.every(
      (param) =>
        typeof param.name === 'string' &&
        isText(param.unit) &&
        typeof param.isRequired === 'boolean' &&
        isParameterValues(param.values),
    )
  );
}

export function isCategory(value: unknown): value is Category {
  return (
    isRow(value) &&
    typeof value.id === 'string' &&
    isEntry(value) &&
    isText(value.description) &&
    isText(value.imageUrl)
  );
}

export function isCategoryList(value: unknown): value is Category[] {
  return uniqueRows(value) && value.every(isCategory);
}

export function isMaterialList(value: unknown): value is Material[] {
  return uniqueRows(value) && value.every((item) => isEntry(item) && isText(item.description));
}

export function isHexColor(value: unknown) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

export function isColorList(value: unknown): value is Color[] {
  return uniqueRows(value) && value.every((item) => isEntry(item) && isHexColor(item.hexCode));
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function validRating(item: Row) {
  return (
    isCount(item.reviewCount) &&
    typeof item.averageRating === 'number' &&
    (item.reviewCount === 0
      ? item.averageRating === 0
      : item.averageRating >= 1 && item.averageRating <= 5)
  );
}

export function isPage(value: unknown): value is Page<Row> {
  if (!isRow(value)) return false;
  const { content, page, size, totalElements, totalPages } = value;
  return (
    isCount(page) &&
    isCount(size) &&
    size > 0 &&
    size <= MAX_PAGE_SIZE &&
    isCount(totalElements) &&
    totalPages === Math.ceil(totalElements / size) &&
    uniqueRows(content) &&
    content.length === Math.max(0, Math.min(size, totalElements - page * size))
  );
}
export function isProductSummary(item: unknown): item is ProductSummary {
  return isAdminSummary(item) && item.isActive;
}

export function isAdminSummary(item: unknown): item is ProductSummary {
  return (
    isRow(item) &&
    typeof item.id === 'string' &&
    /^\d+$/.test(item.id) &&
    isEntry(item) &&
    typeof item.categoryId === 'string' &&
    /^\d+$/.test(item.categoryId) &&
    typeof item.basePrice === 'number' &&
    Number.isFinite(item.basePrice) &&
    item.basePrice >= 0 &&
    isText(item.mainImageUrl) &&
    validRating(item)
  );
}

export function isProductPage(value: unknown): value is Page<ProductSummary> {
  return isPage(value) && value.content.every(isProductSummary);
}

export function hasProductFields(product: Row) {
  return (
    typeof product.id === 'string' &&
    typeof product.categoryId === 'string' &&
    isEntry(product) &&
    hasDates(product) &&
    isText(product.description) &&
    isText(product.warranty) &&
    typeof product.basePrice === 'number' &&
    Number.isFinite(product.basePrice) &&
    product.basePrice >= 0 &&
    isProductParameters(product.parameters) &&
    isProductImages(product.images)
  );
}

export function isProduct(value: unknown): value is Product {
  return (
    isRow(value) &&
    hasProductFields(value) &&
    typeof value.categoryName === 'string' &&
    validRating(value) &&
    isProductMaterials(value.materials) &&
    isProductColors(value.colors)
  );
}

export function isProductMaterials(value: unknown): value is Product['materials'] {
  return (
    uniqueRows(value) &&
    value.every(
      (entry) =>
        typeof entry.name === 'string' &&
        isText(entry.description) &&
        Number.isFinite(entry.priceModifier),
    )
  );
}
export function isProductColors(value: unknown): value is Product['colors'] {
  return (
    uniqueRows(value) &&
    value.every(
      (entry) =>
        typeof entry.name === 'string' &&
        isHexColor(entry.hexCode) &&
        Number.isFinite(entry.priceModifier),
    )
  );
}
export function isProductImages(value: unknown): value is Product['images'] {
  return (
    uniqueRows(value) &&
    value.filter((image) => image.isMain).length <= 1 &&
    value.every(
      (image) =>
        typeof image.imageUrl === 'string' &&
        typeof image.isMain === 'boolean' &&
        Number.isInteger(image.displayOrder),
    )
  );
}
export function isProductPrice(value: unknown): value is ProductPrice {
  return (
    isRow(value) &&
    typeof value.productId === 'string' &&
    isCount(value.quantity) &&
    value.quantity > 0 &&
    [value.basePrice, value.unitPrice, value.totalPrice].every(
      (amount) => typeof amount === 'number' && amount >= 0 && Number.isFinite(amount),
    ) &&
    [value.materialPriceModifier, value.colorPriceModifier, value.parametersPriceModifier].every(
      Number.isFinite,
    )
  );
}
