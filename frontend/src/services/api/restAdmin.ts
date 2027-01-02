import type { AdminRequest, AdminService, Directory, Entry, ProductChange } from '../adminService';
import type { Page } from '../../types/api.types';
import type { Product, ProductSummary } from '../../types/product.types';
import { checkSnapshot, productErrors, validAmount } from '../adminValidation';
import {
  isCategoryList,
  isColorList,
  isMaterialList,
  isPage,
  isProduct,
  isAdminSummary,
  isProductColors,
  isProductMaterials,
  isProductImages,
  isProductParameters,
  isParameterValues,
} from '../catalogValidation';
import { isId } from '../cartValidation';
import { validateImage } from '../catalogUpload';
import { isRow } from '../validation';
import { ApiError } from './ApiError';
import { httpRequest } from './httpClient';
import { productQuery } from '../../features/catalog/productQuery';

const PRODUCTS = '/admin/products';
const lists = { categories: isCategoryList, materials: isMaterialList, colors: isColorList };

function segment(id: string) {
  if (!isId(id))
    throw new ApiError({
      path: '/admin',
      code: 'RESOURCE_NOT_FOUND',
      status: 404,
      message: 'Запись не найдена.',
    });
  return '/' + id;
}
function isEntry(kind: Directory, id?: string) {
  return (value: unknown): value is Entry =>
    lists[kind]([value]) && isRow(value) && isId(value.id) && (!id || value.id === id);
}

function validModifier(item: { id: string; priceModifier: number }) {
  return isId(item.id) && validAmount(item.priceModifier);
}
function validParameter(item: Product['parameters'][number]) {
  return isId(item.id) && item.values.every(validModifier);
}
function validImage(image: Product['images'][number]) {
  return isId(image.id) && !!image.imageUrl.trim() && image.displayOrder >= 0;
}
function isAdminProduct(value: unknown): value is Product {
  if (!isProduct(value)) return false;
  const { images } = value;
  return (
    isId(value.id) &&
    !productErrors(value).length &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    Number.isFinite(Date.parse(value.updatedAt)) &&
    value.materials.every(validModifier) &&
    value.colors.every(validModifier) &&
    value.parameters.every(validParameter) &&
    (!images.length || images.some((image) => image.isMain)) &&
    images.every((image) => validImage(image) && image.displayOrder < images.length) &&
    new Set(images.map((image) => image.displayOrder)).size === images.length
  );
}
function getProduct(id: string, req: AdminRequest) {
  return httpRequest(PRODUCTS + segment(id), {
    ...req,
    expectedStatus: 200,
    validate: (v): v is Product => isAdminProduct(v) && v.id === id,
  });
}
async function upload(file: File, req: AdminRequest) {
  await validateImage(file);
  const body = new FormData();
  body.append('file', file);
  const response = await httpRequest('/admin/uploads/images', {
    ...req,
    method: 'POST',
    body,
    expectedStatus: 201,
    validate: (v): v is { fileName: string; fileUrl: string; fileType: string } =>
      isRow(v) &&
      typeof v.fileName === 'string' &&
      typeof v.fileUrl === 'string' &&
      !!v.fileUrl.trim() &&
      v.fileType === file.type,
  });
  return response.fileUrl;
}

type Check = (v: unknown) => boolean;
async function save(
  path: string,
  method: 'PUT' | 'PATCH' | 'POST',
  body: object,
  validate: Check,
  req: AdminRequest,
) {
  return httpRequest(path, {
    ...req,
    method,
    body,
    expectedStatus: method === 'POST' ? 201 : 200,
    allowNoContent: method !== 'POST',
    validate: (v): v is object => validate(v),
  });
}
async function remove(path: string, req: AdminRequest) {
  await httpRequest(path, { ...req, method: 'DELETE', expectedStatus: 204 });
}
function imageResponse(value: unknown, id?: string) {
  const images = [value];
  return isProductImages(images) && validImage(images[0]) && (!id || images[0].id === id);
}
async function writeProduct(original: Product, change: ProductChange, req: AdminRequest) {
  const path = PRODUCTS + segment(original.id);
  const validate = (v: unknown) => isAdminProduct(v) && v.id === original.id;
  switch (change.type) {
    case 'details':
      return save(path, 'PUT', change.data, validate, req);
    case 'visibility':
      return save(path + '/visibility', 'PATCH', { isActive: change.isActive }, validate, req);
    case 'materials':
      return save(
        path + '/materials',
        'PUT',
        { materials: change.materials },
        (v) => isProductMaterials(v) && v.every(validModifier),
        req,
      );
    case 'colors':
      return save(
        path + '/colors',
        'PUT',
        { colors: change.colors },
        (v) => isProductColors(v) && v.every(validModifier),
        req,
      );
    case 'addImage': {
      const body = new FormData();
      body.append('file', change.file);
      body.append('isMain', String(change.data.isMain));
      body.append('displayOrder', String(change.data.displayOrder));
      return save(path + '/images', 'POST', body, imageResponse, req);
    }
    case 'image':
      return save(
        path + '/images' + segment(change.id),
        'PATCH',
        change.data,
        (v) => imageResponse(v, change.id),
        req,
      );
    case 'removeImage':
      return remove(path + '/images' + segment(change.id), req);
    case 'removeParameter':
      return remove(path + '/parameters' + segment(change.id), req);
    case 'removeValue':
      return remove(
        '/admin/parameters' + segment(change.parameterId) + '/values' + segment(change.id),
        req,
      );
    case 'parameter':
    case 'value': {
      const parameter = change.type === 'parameter';
      const url = parameter
        ? path + '/parameters'
        : '/admin/parameters' + segment(change.parameterId) + '/values';
      return save(
        url + (change.id ? segment(change.id) : ''),
        change.id ? 'PUT' : 'POST',
        change.data,
        (v) => {
          if (!isRow(v) || (change.id && v.id !== change.id)) return false;
          const items = [v];
          return parameter
            ? isProductParameters(items) && items.every(validParameter)
            : isParameterValues(items) && items.every(validModifier);
        },
        req,
      );
    }
  }
}

export const restAdmin: AdminService = {
  entries: (kind, req) =>
    httpRequest('/admin/' + kind, {
      ...req,
      expectedStatus: 200,
      validate: (v): v is Entry[] => lists[kind](v) && v.every((item) => isId(item.id)),
    }),
  entry: (kind, id, req) =>
    httpRequest('/admin/' + kind + segment(id), {
      ...req,
      expectedStatus: 200,
      validate: isEntry(kind, id),
    }),
  async changeEntry(kind, change, req) {
    const original = change.original;
    const path = '/admin/' + kind + (original ? segment(original.id) : '');
    if (original) checkSnapshot(original, await restAdmin.entry(kind, original.id, req));
    if (change.type === 'remove') return remove(path, req);
    if (change.type === 'visibility') {
      await save(
        path + '/visibility',
        'PATCH',
        { isActive: change.isActive },
        isEntry(kind, original?.id),
        req,
      );
      return;
    }
    const body = change.file
      ? { ...change.data, imageUrl: await upload(change.file, req) }
      : change.data;
    if (change.file && original)
      checkSnapshot(original, await restAdmin.entry(kind, original.id, req));
    await save(path, original ? 'PUT' : 'POST', body, isEntry(kind, original?.id), req);
  },
  products: (filters, req) =>
    httpRequest(PRODUCTS, {
      ...req,
      query: productQuery(filters),
      expectedStatus: 200,
      validate: (v): v is Page<ProductSummary> =>
        isPage(v) &&
        v.content.every(
          (item) =>
            isAdminSummary(item) &&
            isId(item.id) &&
            isId(item.categoryId) &&
            validAmount(item.basePrice),
        ),
    }),
  product: getProduct,
  create: (data, req) =>
    httpRequest(PRODUCTS, {
      ...req,
      method: 'POST',
      body: { ...data, isActive: false },
      expectedStatus: 201,
      validate: (v): v is Product => isAdminProduct(v) && !v.isActive,
    }),
  async change(original, change, req) {
    if (change.type === 'addImage') await validateImage(change.file);
    checkSnapshot(original, await getProduct(original.id, req));
    const updated = await writeProduct(original, change, req);
    if (isProduct(updated)) return updated;
    return getProduct(original.id, req);
  },
  async remove(original, req) {
    checkSnapshot(original, await getProduct(original.id, req));
    await remove(PRODUCTS + segment(original.id), req);
  },
};
