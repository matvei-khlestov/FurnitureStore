import type { AdminRequest, AdminService, Directory, Entry, EntryChange } from '../adminService';
import { CatalogConflict, checkSnapshot, entryErrors } from '../adminValidation';
import { ApiError } from '../api/ApiError';
import { validateImage } from '../catalogUpload';
import { discardImage, saveImage } from '../storage/catalogImages';
import {
  checkUnused,
  deleteProduct,
  details,
  editProduct,
  findRow,
  invalid,
  nextId,
} from './adminProduct';
import { sessionUser, validateFields } from './mockAuth';
import { getProducts, productDetails } from './mockCatalog';
import { tokenDigest } from './mockCredentials';
import { mockStore } from './mockStore';
import type { MockState, StoredProduct } from './seed';

async function request<T>(
  { token, signal }: AdminRequest,
  resource: string,
  write: boolean,
  action: (state: MockState) => T,
) {
  const digest = await tokenDigest(token);
  const run = (state: MockState) => {
    if (sessionUser(state, digest).role !== 'ADMIN')
      throw new ApiError({
        path: '/api/admin/' + resource,
        status: 403,
        code: 'ACCESS_DENIED',
        message: 'Доступ разрешён только администратору.',
      });
    return action(state);
  };
  try {
    return await (write ? mockStore.update(run, signal) : mockStore.read(run, signal));
  } catch (cause) {
    if (signal?.aborted || cause instanceof ApiError) throw cause;
    if (cause instanceof CatalogConflict) throw cause;
    throw new ApiError(
      {
        path: '/api/admin/' + resource,
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'Не удалось обработать данные каталога. Проверьте доступ к хранилищу браузера.',
      },
      cause,
    );
  }
}

// Only newly allocated keys can be linked. Existing keys may be kept or removed, never reattached.
async function withImage<T>(file: File | undefined, commit: (url?: string) => Promise<T>) {
  if (!file) return commit();
  await validateImage(file);
  let url: string;
  try {
    url = await saveImage(file);
  } catch (cause) {
    throw new ApiError(
      {
        path: '/api/admin/uploads/images',
        status: 500,
        code: 'INTERNAL_ERROR',
        message:
          'Не удалось сохранить изображение. Проверьте доступ к хранилищу и свободное место.',
      },
      cause,
    );
  }
  try {
    return await commit(url);
  } catch (error) {
    await discardImage(url);
    throw error;
  }
}

function unusedImage(state: MockState, key?: string | null) {
  if (
    key?.startsWith('idb:') &&
    !state.categories.some((c) => c.imageUrl === key) &&
    !state.products.some((p) => p.images.some((i) => i.imageUrl === key))
  )
    return key;
}
function editDirectory(state: MockState, kind: Directory, change: EntryChange, url?: string) {
  const rows: Entry[] = state[kind];
  const path = '/api/admin/' + kind;
  const row = change.original && findRow(rows, change.original.id, path);
  if (change.original && row) checkSnapshot(change.original, row);
  const old = row && 'imageUrl' in row ? row.imageUrl : null;
  if (change.type === 'remove' && row) {
    const used =
      kind === 'categories'
        ? state.products.some((p) => p.categoryId === row.id)
        : kind === 'colors'
          ? state.products.some((p) => p.colors.some((c) => c.colorId === row.id)) ||
            state.cartItems.some((item) => item.colorId === row.id)
          : state.products.some((p) => p.materials.some((m) => m.materialId === row.id)) ||
            state.cartItems.some((item) => item.materialId === row.id);
    checkUnused(used, path);
    rows.splice(rows.indexOf(row), 1);
  } else if (change.type === 'visibility' && row) {
    if (typeof change.isActive !== 'boolean') invalid('Проверьте доступность.', path);
    row.isActive = change.isActive;
  } else if (change.type === 'save') {
    const { data } = change;
    validateFields(path, entryErrors(kind, data));
    const base = { name: data.name.trim(), isActive: data.isActive, id: row?.id ?? nextId(rows) };
    let entry: Entry;
    if (kind === 'colors' && 'hexCode' in data) entry = { ...base, hexCode: data.hexCode };
    else if ('description' in data) {
      const description = data.description?.trim() || null;
      if (kind === 'categories') {
        if (!('imageUrl' in data) || (data.imageUrl !== null && data.imageUrl !== old))
          invalid('Загрузите файл изображения.', path);
        entry = { ...base, description, imageUrl: url ?? data.imageUrl };
      } else entry = { ...base, description };
    } else return invalid('Проверьте поля справочника.', path);
    if (row) Object.assign(row, entry);
    else rows.push(entry);
  } else invalid('Выберите запись справочника.', path);
  return unusedImage(state, old);
}
export const mockAdmin: AdminService = {
  entries: (kind, req) => request(req, kind, false, (state) => state[kind]),
  entry: (kind, id, req) =>
    request(req, kind + '/' + id, false, (state) =>
      findRow<Entry>(state[kind], id, '/api/admin/' + kind),
    ),
  async changeEntry(kind, change, req) {
    const file = change.type === 'save' ? change.file : undefined;
    if (change.original)
      checkSnapshot(change.original, await mockAdmin.entry(kind, change.original.id, req));
    else if (file) await request(req, kind, false, () => undefined);
    if (file && kind !== 'categories') invalid('Изображение можно добавить только к категории.');
    const unused = await withImage(file, (url) =>
      request(req, kind, true, (state) => editDirectory(state, kind, change, url)),
    );
    if (unused) await discardImage(unused);
  },
  products: (query, req) =>
    request(req, 'products', false, (state) => getProducts(state, query, true)),
  product: (id, req) =>
    request(req, 'products/' + id, false, (state) =>
      productDetails(state, findRow(state.products, id), true),
    ),
  create: (data, req) =>
    request(req, 'products', true, (state) => {
      const now = new Date().toISOString();
      const item: StoredProduct = {
        ...details(state, data),
        id: nextId(state.products),
        isActive: false,
        createdAt: now,
        updatedAt: now,
        images: [],
        materials: [],
        colors: [],
        parameters: [],
      };
      state.products.unshift(item);
      return productDetails(state, item, true);
    }),
  async change(original, change, req) {
    checkSnapshot(original, await mockAdmin.product(original.id, req));
    const { result, unused } = await withImage(
      change.type === 'addImage' ? change.file : undefined,
      (url) =>
        request(req, 'products/' + original.id, true, (state) => {
          const item = findRow(state.products, original.id);
          checkSnapshot(original, productDetails(state, item, true));
          const old =
            change.type === 'removeImage' ? findRow(item.images, change.id).imageUrl : null;
          const result = editProduct(state, item, change, url);
          return { result, unused: unusedImage(state, old) };
        }),
    );
    if (unused) await discardImage(unused);
    return result;
  },
  async remove(original, req) {
    checkSnapshot(original, await mockAdmin.product(original.id, req));
    await request(req, 'products/' + original.id, true, (state) => {
      const item = findRow(state.products, original.id);
      checkSnapshot(original, productDetails(state, item, true));
      deleteProduct(state, item);
    });
  },
};
