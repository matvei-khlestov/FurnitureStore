import type { ProductChange, ProductData } from '../adminService';
import {
  AMOUNT_ERROR,
  parameterErrors,
  productErrors,
  publicationIssue,
  validAmount,
  valueErrors,
} from '../adminValidation';
import { ApiError } from '../api/ApiError';
import { validateFields } from './mockAuth';
import { productDetails } from './mockCatalog';
import type { MockState, StoredProduct } from './seed';

const PRODUCTS = '/api/admin/products';

export function findRow<T extends { id: string }>(rows: T[], id: string, path = PRODUCTS) {
  const row = rows.find((item) => item.id === id);
  if (!row)
    throw new ApiError({
      path,
      status: 404,
      code: 'RESOURCE_NOT_FOUND',
      message: 'Запись каталога не найдена.',
    });
  return row;
}
export function nextId(rows: { id: string }[]) {
  return String(
    rows.reduce(
      (max, item) => (BigInt(item.id) > max ? BigInt(item.id) : max),
      BigInt(Date.now()),
    ) + 1n,
  );
}
export function checkUnused(used: boolean, path = PRODUCTS) {
  if (used)
    throw new ApiError({
      path,
      status: 409,
      code: 'RESOURCE_IN_USE',
      message: 'Запись используется. Сначала удалите связи или скройте запись, если это возможно.',
    });
}
export function invalid(message: string, path = PRODUCTS): never {
  throw new ApiError({ path, status: 400, code: 'VALIDATION_ERROR', message });
}

export function details(state: MockState, data: ProductData) {
  validateFields(PRODUCTS, productErrors(data));
  if (!state.categories.some((category) => category.id === data.categoryId))
    invalid('Категория не найдена.');
  return {
    categoryId: data.categoryId,
    name: data.name.trim(),
    description: data.description?.trim() || null,
    basePrice: data.basePrice,
    warranty: data.warranty?.trim() || null,
    isActive: data.isActive,
  };
}

export function deleteProduct(state: MockState, product: StoredProduct) {
  const { id, images, parameters, colors, materials } = product;
  checkUnused(
    Boolean(
      images.length ||
      parameters.length ||
      colors.length ||
      materials.length ||
      state.cartItems.some((item) => item.productId === id) ||
      state.favorites.some((item) => item.productId === id) ||
      state.orderItems.some((item) => item.productId === id) ||
      state.reviews.some((item) => item.productId === id),
    ),
  );
  state.products.splice(state.products.indexOf(product), 1);
}

function editImages(
  state: MockState,
  product: StoredProduct,
  change: Extract<ProductChange, { type: 'image' | 'addImage' | 'removeImage' }>,
  url?: string,
) {
  const images = product.images.sort((a, b) => a.displayOrder - b.displayOrder);
  const target = change.type === 'addImage' ? undefined : findRow(images, change.id);
  if (target) images.splice(images.indexOf(target), 1);
  if (change.type !== 'removeImage') {
    const { isMain, displayOrder } = change.data;
    if (
      typeof isMain !== 'boolean' ||
      !Number.isInteger(displayOrder) ||
      displayOrder < 0 ||
      displayOrder > images.length
    )
      invalid('Проверьте порядок изображений.');
    if (!target && !url) invalid('Сначала загрузите изображение.');
    const item = target ?? {
      id: nextId(state.products.flatMap((p) => p.images)),
      imageUrl: url ?? '',
      isMain: false,
      displayOrder,
    };
    if (isMain) {
      for (const image of images) image.isMain = false;
      item.isMain = true;
    }
    images.splice(displayOrder, 0, item);
  }
  if (images.length && !images.some((image) => image.isMain)) images[0].isMain = true;
  images.forEach((image, index) => {
    image.displayOrder = index;
  });
}

function editParameters(
  state: MockState,
  product: StoredProduct,
  change: Extract<
    ProductChange,
    { type: 'parameter' | 'removeParameter' | 'value' | 'removeValue' }
  >,
) {
  const all = state.products.flatMap((item) => item.parameters);
  const { parameters } = product;
  if (change.type === 'parameter') {
    const { id, data } = change;
    validateFields(PRODUCTS, parameterErrors(data, parameters, id));
    const fields = {
      name: data.name.trim(),
      unit: data.unit?.trim() || null,
      isRequired: data.isRequired,
    };
    if (id !== undefined) Object.assign(findRow(parameters, id), fields);
    else parameters.push({ ...fields, id: nextId(all), values: [] });
    return;
  }
  if (change.type === 'removeParameter') {
    const parameter = findRow(parameters, change.id);
    checkUnused(parameter.values.length > 0);
    parameters.splice(parameters.indexOf(parameter), 1);
    return;
  }
  const parameter = findRow(parameters, change.parameterId);
  const { values } = parameter;
  if (change.type === 'removeValue') {
    const target = findRow(values, change.id);
    checkUnused(state.cartItemParameters.some((row) => row.parameterValueId === target.id));
    values.splice(values.indexOf(target), 1);
    return;
  }
  const { id, data } = change;
  validateFields(PRODUCTS, valueErrors(data, parameter, id));
  const fields = {
    value: data.value.trim(),
    priceModifier: data.priceModifier,
    isDefault: data.isDefault,
  };
  if (fields.isDefault) for (const value of values) value.isDefault = false;
  if (id !== undefined) Object.assign(findRow(values, id), fields);
  else values.push({ ...fields, id: nextId(all.flatMap((p) => p.values)) });
}

function checkLinks(rows: { id: string }[], links: { id: string; priceModifier: number }[]) {
  const seen = new Set<string>();
  for (const { id, priceModifier } of links) {
    if (!rows.some((item) => item.id === id) || seen.has(id))
      invalid('Проверьте выбранные связи. Повторения недопустимы.');
    seen.add(id);
    if (!validAmount(priceModifier)) invalid(AMOUNT_ERROR);
  }
}
export function editProduct(
  state: MockState,
  product: StoredProduct,
  change: ProductChange,
  url?: string,
) {
  switch (change.type) {
    case 'details':
      Object.assign(product, details(state, change.data));
      break;
    case 'visibility':
      if (typeof change.isActive !== 'boolean') invalid('Проверьте доступность товара.');
      product.isActive = change.isActive;
      break;
    case 'materials':
      checkLinks(
        state.materials,
        change.materials.map((link) => ({
          id: link.materialId,
          priceModifier: link.priceModifier,
        })),
      );
      product.materials = change.materials.map(({ materialId, priceModifier }) => ({
        materialId,
        priceModifier,
      }));
      break;
    case 'colors':
      checkLinks(
        state.colors,
        change.colors.map((link) => ({ id: link.colorId, priceModifier: link.priceModifier })),
      );
      product.colors = change.colors.map(({ colorId, priceModifier }) => ({
        colorId,
        priceModifier,
      }));
      break;
    case 'addImage':
    case 'image':
    case 'removeImage':
      editImages(state, product, change, url);
      break;
    default:
      editParameters(state, product, change);
  }
  product.updatedAt = new Date(
    Math.max(Date.now(), Date.parse(product.updatedAt) + 1),
  ).toISOString();
  const result = productDetails(state, product, true);
  if (product.isActive && !['image', 'removeImage', 'addImage'].includes(change.type)) {
    const issue = publicationIssue(result, state);
    if (issue)
      invalid(
        issue +
          (change.type === 'visibility'
            ? ''
            : ' Чтобы изменить конфигурацию, сначала скройте товар.'),
      );
  }
  return result;
}
