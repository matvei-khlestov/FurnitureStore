import type { Order, OrderPrice, OrderPriceRequest } from '../../types/order.types';
import type { OrderService } from '../orderService';
import { validCreatedOrder, validPriceResponse } from '../orderValidation';
import { httpRequest } from './httpClient';

function delivery(data: Omit<OrderPriceRequest, 'cartItemIds'>) {
  return {
    deliveryType: data.deliveryType,
    deliveryAddress: data.deliveryType === 'DELIVERY' ? data.deliveryAddress : null,
    assemblyRequired: data.assemblyRequired,
  };
}

export const restOrders: OrderService = {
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
