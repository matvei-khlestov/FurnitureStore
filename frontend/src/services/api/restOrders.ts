import { CANCELLATION_COMMENT } from '../../constants/orderStatus';
import {
  ACCEPT_ATTACHMENTS,
  attachmentError,
  matchesFileType,
} from '../../utils/attachmentValidation';
import { ApiError } from './ApiError';
import { DEFAULT_PAGE_SIZE } from '../../features/catalog/productQuery';
import type { Page } from '../../types/api.types';
import type {
  Order,
  OrderAttachment,
  OrderDetails,
  OrderPrice,
  OrderPriceRequest,
  OrderSummary,
} from '../../types/order.types';
import type { OrderService } from '../orderService';
import {
  isOrder,
  isOrderAttachments,
  isOrderDetails,
  isOrderHistory,
  isOrderPage,
  isOrderResourceId,
  validCreatedOrder,
  validPriceResponse,
} from '../orderValidation';
import { httpRequest } from './httpClient';

function delivery(data: Omit<OrderPriceRequest, 'cartItemIds'>) {
  return {
    deliveryType: data.deliveryType,
    deliveryAddress: data.deliveryType === 'DELIVERY' ? data.deliveryAddress : null,
    assemblyRequired: data.assemblyRequired,
  };
}

function orderPath(id: string) {
  if (!isOrderResourceId(id))
    throw new ApiError({
      status: 404,
      code: 'RESOURCE_NOT_FOUND',
      path: '/orders',
      message: 'Заявка не найдена',
    });
  return '/orders/' + id;
}

// Keep quoted semicolons inside the filename. A candidate must be a safe
// leaf name with an extension matching the response MIME type.
function downloadFile(blob: Blob, header: string | null, fallback: string) {
  function candidate(name?: string) {
    const value = name?.trim();
    if (!value || /[\\/:*?"<>|\u202a-\u202e\u2066-\u2069]/u.test(value)) return;
    if ([...value].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return;
    const file = new File([blob], value, { type: blob.type });
    return attachmentError(file) ? undefined : file;
  }

  let basic: string | undefined;
  const parameters = /;\s*([^;=\s]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;"]*))\s*(?=;|$)/g;
  for (const [, key, quoted, plain] of (header ?? '').matchAll(parameters)) {
    if (key.toLowerCase() === 'filename') basic = quoted ?? plain;
    if (key.toLowerCase() !== 'filename*') continue;
    const extended = plain?.match(/^UTF-8'[^']*'(.+)$/i);
    if (!extended) continue;
    try {
      const file = candidate(decodeURIComponent(extended[1]));
      if (file) return file;
    } catch (error) {
      if (!(error instanceof URIError)) throw error;
    }
  }
  return candidate(basic) ?? candidate(fallback);
}

export const restOrders: OrderService = {
  getAll({ page = 0, size = DEFAULT_PAGE_SIZE, status }, token, signal) {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (status) query.set('status', status);
    return httpRequest('/orders', {
      query,
      token,
      signal,
      expectedStatus: 200,
      validate: (value): value is Page<OrderSummary> =>
        isOrderPage(value) && value.page === page && value.size === size,
    });
  },
  async getById(id, token, signal) {
    return httpRequest(orderPath(id), {
      token,
      signal,
      expectedStatus: 200,
      validate: (value): value is OrderDetails => isOrderDetails(value) && value.id === id,
    });
  },
  async getHistory(id, token, signal) {
    return httpRequest(orderPath(id) + '/history', {
      token,
      signal,
      expectedStatus: 200,
      validate: isOrderHistory,
    });
  },
  async getAttachments(id, token, signal) {
    return httpRequest(orderPath(id) + '/attachments', {
      token,
      signal,
      expectedStatus: 200,
      validate: (value): value is OrderAttachment[] => isOrderAttachments(value, id),
    });
  },
  async download(id, attachment, token, signal) {
    const root = orderPath(id) + '/attachments';
    if (!isOrderResourceId(attachment.id))
      throw new ApiError({
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
        path: root,
        message: 'Вложение не найдено',
      });
    const path = root + '/' + attachment.id + '/download';
    const { blob, headers } = await httpRequest(path, {
      token,
      signal,
      expectedStatus: 200,
      responseType: 'blob',
      headers: { Accept: ACCEPT_ATTACHMENTS + ',application/json' },
    });
    const file = downloadFile(blob, headers.get('Content-Disposition'), attachment.fileName);
    if (!file || file.type !== attachment.fileType || !(await matchesFileType(file)))
      throw new ApiError({
        status: 200,
        code: 'INVALID_RESPONSE',
        path,
        message: 'Получен некорректный файл.',
      });
    signal?.throwIfAborted();
    return file;
  },
  async cancel(id, token, signal) {
    return httpRequest(orderPath(id) + '/cancel', {
      method: 'PATCH',
      token,
      signal,
      expectedStatus: 200,
      body: { comment: CANCELLATION_COMMENT },
      validate: (value): value is Order =>
        isOrder(value) && value.id === id && value.status === 'CANCELLED',
    });
  },
  calculatePrice(data, token, signal) {
    return httpRequest('/orders/calculate-price', {
      method: 'POST',
      token,
      signal,
      body: { cartItemIds: data.cartItemIds, ...delivery(data) },
      validate: (value): value is OrderPrice => validPriceResponse(value, data),
    });
  },
  create(data, files, token, signal) {
    const { calculationId, customerName, customerEmail, customerPhone, comment } = data;
    const items = data.items.map(({ cartItemId, comment }) => ({ cartItemId, comment }));
    const payload = {
      calculationId,
      customerName,
      customerEmail,
      customerPhone,
      ...delivery(data),
      comment,
      items,
    };
    const body = new FormData();
    body.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    for (const file of files.attachments) body.append('attachments', file);
    for (const { cartItemId } of items) {
      for (const file of files.itemAttachments[cartItemId] ?? [])
        body.append('itemAttachments_' + cartItemId, file);
    }
    return httpRequest('/orders', {
      method: 'POST',
      token,
      signal,
      body,
      validate: (value): value is Order => validCreatedOrder(value, data),
    });
  },
};
