import { contacts } from '../../features/checkout/validation';
import type { CartItem } from '../../types/cart.types';
import type { CreateOrderRequest, Order, OrderFiles, OrderPrice } from '../../types/order.types';
import { removeCartItems } from './mockCart';
import type { OrderState } from './orderState';
import type { MockState } from './seed';

// Keep high-water marks even when historical records are removed.
export function nextOrderId(state: MockState, key: keyof OrderState | 'number') {
  if (
    !state.orderSequences ||
    typeof state.orderSequences !== 'object' ||
    Array.isArray(state.orderSequences)
  )
    state.orderSequences = {};
  const counters = state.orderSequences;
  const last = counters[key];
  let max = last && /^\d+$/.test(last) ? BigInt(last) : 0n;
  if (!max || key === 'number' || key === 'orderStatusHistory') {
    const ids =
      key === 'number'
        ? state.orders.map((order) => order.orderNumber.match(/^FS-\d{4}-(\d+)$/)?.[1] ?? '0')
        : state[key].map((row) => row.id);
    for (const id of ids) if (BigInt(id) > max) max = BigInt(id);
  }
  const id = String(max + 1n);
  counters[key] = id;
  return id;
}

export function saveOrder(
  state: MockState,
  userId: string,
  request: CreateOrderRequest,
  files: OrderFiles,
  items: CartItem[],
  price: Omit<OrderPrice, 'calculationId'>,
): Order {
  const date = new Date();
  const now = date.toISOString();
  const number = nextOrderId(state, 'number');
  if (number.length > 6) throw new RangeError('Исчерпаны номера заявок.');
  const orderId = nextOrderId(state, 'orders');
  const order: Order = {
    id: orderId,
    orderNumber: 'FS-' + date.getFullYear() + '-' + number.padStart(6, '0'),
    ...contacts(request),
    deliveryType: request.deliveryType,
    deliveryAddress: request.deliveryType === 'DELIVERY' ? request.deliveryAddress.trim() : null,
    deliveryPrice: price.deliveryPrice,
    assemblyRequired: request.assemblyRequired,
    assemblyPrice: price.assemblyPrice,
    totalPrice: price.totalPrice,
    comment: request.comment?.trim() || null,
    status: 'PENDING',
    rejectionReason: null,
    createdAt: now,
    updatedAt: now,
  };
  state.orders.push({ ...order, userId });
  function attach(list: File[], orderItemId: string | null) {
    for (const file of list) {
      const id = nextOrderId(state, 'orderAttachments');
      state.orderAttachments.push({
        id,
        orderId,
        orderItemId,
        fileName: file.name,
        fileType: file.type,
        fileUrl: 'mock:metadata/' + id,
        uploadedAt: now,
      });
    }
  }
  attach(files.attachments, null);
  const comments = new Map(
    request.items.map((item) => [item.cartItemId, item.comment?.trim() || null]),
  );
  for (const item of items) {
    const orderItemId = nextOrderId(state, 'orderItems');
    const {
      productId,
      productName,
      materialName,
      colorName,
      quantity,
      calculatedPrice,
      totalPrice,
    } = item;
    state.orderItems.push({
      id: orderItemId,
      orderId,
      productId,
      productName,
      materialName,
      colorName,
      quantity,
      unitPrice: calculatedPrice,
      totalPrice,
      comment: comments.get(item.id) ?? null,
    });
    for (const p of item.parameters) {
      state.orderItemParameters.push({
        id: nextOrderId(state, 'orderItemParameters'),
        orderItemId,
        parameterName: p.name,
        parameterValue: p.value,
        unit: p.unit,
        priceModifier: p.priceModifier,
      });
    }
    attach(files.itemAttachments[item.id] ?? [], orderItemId);
  }
  state.orderStatusHistory.push({
    id: nextOrderId(state, 'orderStatusHistory'),
    orderId,
    previousStatus: null,
    newStatus: 'PENDING',
    changedBy: userId,
    comment: 'Заявка создана покупателем',
    changedAt: now,
  });
  removeCartItems(state, new Set(comments.keys()));
  return order;
}
