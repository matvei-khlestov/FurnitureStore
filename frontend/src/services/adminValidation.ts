import type { FieldError } from '../types/api.types';
import type { Product, ProductSummary, ProductParameter } from '../types/product.types';
import type {
  Directory,
  Entry,
  EntryData,
  ParameterData,
  ProductData,
  ValueData,
  Directories,
} from './adminService';
import { isId, isMoney } from './cartValidation';
import { isHexColor } from './catalogValidation';
import { isRow } from './validation';

export class CatalogConflict extends Error {
  constructor() {
    super(
      'Данные были изменены в другой вкладке или сессии. Загрузите актуальные данные перед сохранением.',
    );
  }
}

// Compare DTO fields independently of the order of keys in the JSON response.
function same(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right))
    return left.length === right.length && left.every((item, i) => same(item, right[i]));
  return (
    isRow(left) &&
    isRow(right) &&
    Object.keys(left).length === Object.keys(right).length &&
    Object.keys(left).every((key) => same(left[key], right[key]))
  );
}
export function checkSnapshot(
  original: Entry | Product | ProductSummary,
  current: Entry | Product | ProductSummary,
) {
  if (!same(original, current)) throw new CatalogConflict();
}
export function parseAmount(text: string) {
  const value = text.trim().replace(',', '.');
  return /^[+-]?\d+(?:\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
}
export function validAmount(amount: number) {
  return isMoney(amount) && Math.abs(amount) < 10_000_000_000;
}
export const AMOUNT_ERROR = 'Укажите сумму до 9 999 999 999,99 ₽ с точностью до копеек.';

function nameErrors(name: string, limit: number): FieldError[] {
  return typeof name !== 'string' || !name.trim() || Array.from(name.trim()).length > limit
    ? [{ field: 'name', message: 'Введите название длиной до ' + limit + ' символов.' }]
    : [];
}
function activeErrors(value: boolean): FieldError[] {
  return typeof value === 'boolean' ? [] : [{ field: 'isActive', message: 'Укажите доступность.' }];
}
export function entryErrors(kind: Directory, data: EntryData) {
  const issues = [...nameErrors(data.name, 100), ...activeErrors(data.isActive)];
  if (kind === 'colors') {
    if (!('hexCode' in data) || !isHexColor(data.hexCode))
      issues.push({ field: 'hexCode', message: 'Используйте формат #RRGGBB, например #305849.' });
  } else if (
    !('description' in data) ||
    (data.description !== null && typeof data.description !== 'string')
  ) {
    issues.push({ field: 'description', message: 'Проверьте описание.' });
  }
  return issues;
}
export function productErrors(data: ProductData) {
  const errors = [...nameErrors(data.name, 255), ...activeErrors(data.isActive)];
  if (!isId(data.categoryId)) errors.push({ field: 'categoryId', message: 'Выберите категорию.' });
  if (!validAmount(data.basePrice) || data.basePrice < 0)
    errors.push({
      field: 'basePrice',
      message: 'Цена должна быть неотрицательной. ' + AMOUNT_ERROR,
    });
  if (
    data.warranty !== null &&
    (typeof data.warranty !== 'string' || Array.from(data.warranty.trim()).length > 255)
  )
    errors.push({ field: 'warranty', message: 'Не более 255 символов.' });
  if (data.description !== null && typeof data.description !== 'string')
    errors.push({ field: 'description', message: 'Проверьте описание.' });
  return errors;
}
function normalized(text: string) {
  return text.trim().toLocaleLowerCase('ru');
}
export function parameterErrors(data: ParameterData, parameters: ProductParameter[], id?: string) {
  const errors = nameErrors(data.name, 100);
  if (
    !errors.length &&
    parameters.some((p) => p.id !== id && normalized(p.name) === normalized(data.name))
  )
    errors.push({ field: 'name', message: 'Такой параметр уже есть у товара.' });
  if (
    data.unit !== null &&
    (typeof data.unit !== 'string' || Array.from(data.unit.trim()).length > 20)
  )
    errors.push({ field: 'unit', message: 'Не более 20 символов.' });
  if (typeof data.isRequired !== 'boolean')
    errors.push({ field: 'isRequired', message: 'Укажите обязательность параметра.' });
  return errors;
}
export function valueErrors(data: ValueData, parameter: ProductParameter, id?: string) {
  const errors: FieldError[] = [];
  if (
    typeof data.value !== 'string' ||
    !data.value.trim() ||
    Array.from(data.value.trim()).length > 255
  )
    errors.push({ field: 'value', message: 'Введите значение длиной до 255 символов.' });
  else if (
    parameter.values.some((v) => v.id !== id && normalized(v.value) === normalized(data.value))
  )
    errors.push({ field: 'value', message: 'У параметра уже есть такое значение.' });
  if (!validAmount(data.priceModifier))
    errors.push({ field: 'priceModifier', message: AMOUNT_ERROR });
  if (typeof data.isDefault !== 'boolean')
    errors.push({ field: 'isDefault', message: 'Укажите признак значения по умолчанию.' });
  return errors;
}
export function publicationIssue(product: Product, directories: Directories) {
  const issue = productErrors(product)[0];
  if (issue) return issue.message;
  if (!directories.categories.some((c) => c.id === product.categoryId && c.isActive))
    return 'Выберите активную категорию.';
  for (const kind of ['materials', 'colors'] as const) {
    if (
      !product[kind].some((item) => directories[kind].some((e) => e.id === item.id && e.isActive))
    )
      return kind === 'materials'
        ? 'Назначьте хотя бы один активный материал.'
        : 'Назначьте хотя бы один активный цвет.';
    if (product[kind].some((item) => !validAmount(item.priceModifier))) return AMOUNT_ERROR;
  }
  for (const p of product.parameters) {
    if (p.isRequired && !p.values.length)
      return 'Добавьте значение обязательного параметра «' + p.name + '».';
    if (p.values.some((v) => !validAmount(v.priceModifier))) return AMOUNT_ERROR;
  }
}
