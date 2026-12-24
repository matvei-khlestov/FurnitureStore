import type { Category, Color, Material, Product } from '../types/product.types';

type Row = Record<string, unknown>;

export function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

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

export function isText(value: unknown) {
  return value === null || typeof value === 'string';
}

function isEntry(item: Row) {
  return typeof item.name === 'string' && typeof item.isActive === 'boolean';
}

export function hasDates(item: Row) {
  return typeof item.createdAt === 'string' && typeof item.updatedAt === 'string';
}

function validParameters(value: unknown) {
  return (
    uniqueRows(value) &&
    value.every(
      (param) =>
        typeof param.name === 'string' &&
        isText(param.unit) &&
        typeof param.isRequired === 'boolean' &&
        uniqueRows(param.values) &&
        param.values.filter((option) => option.isDefault).length <= 1 &&
        param.values.every(
          (option) =>
            typeof option.value === 'string' &&
            typeof option.isDefault === 'boolean' &&
            Number.isFinite(option.priceModifier),
        ),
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

function isHexColor(value: unknown) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

export function isColorList(value: unknown): value is Color[] {
  return uniqueRows(value) && value.every((item) => isEntry(item) && isHexColor(item.hexCode));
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
    validParameters(product.parameters) &&
    uniqueRows(product.images) &&
    product.images.filter((image) => image.isMain).length <= 1 &&
    product.images.every(
      (image) =>
        typeof image.imageUrl === 'string' &&
        typeof image.isMain === 'boolean' &&
        Number.isInteger(image.displayOrder),
    )
  );
}

export function isProduct(value: unknown): value is Product {
  return (
    isRow(value) &&
    hasProductFields(value) &&
    typeof value.categoryName === 'string' &&
    Number.isFinite(value.averageRating) &&
    Number.isInteger(value.reviewCount) &&
    uniqueRows(value.materials) &&
    value.materials.every(
      (entry) =>
        typeof entry.name === 'string' &&
        isText(entry.description) &&
        Number.isFinite(entry.priceModifier),
    ) &&
    uniqueRows(value.colors) &&
    value.colors.every(
      (entry) =>
        typeof entry.name === 'string' &&
        isHexColor(entry.hexCode) &&
        Number.isFinite(entry.priceModifier),
    )
  );
}
