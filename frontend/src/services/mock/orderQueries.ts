import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../features/catalog/productQuery';
import type { PageQuery, Page } from '../../types/api.types';
import type { OrderDetails, OrderStatus, OrderSummary } from '../../types/order.types';
import { ApiError } from '../api/ApiError';
import { isOrderStatus } from '../orderValidation';
import type { OrderState } from './orderState';

type StoredOrder = OrderState['orders'][number];

// Date.parse keeps milliseconds. PostgreSQL timestamps can also carry microseconds.
function submillis(time: string) {
  return Number(time.match(/\.\d{3}(\d{1,3})/)?.[1].padEnd(3, '0') ?? 0);
}

function compare(aTime: string, aId: string, bTime: string, bId: string) {
  return (
    Date.parse(aTime) - Date.parse(bTime) ||
    submillis(aTime) - submillis(bTime) ||
    (aId === bId ? 0 : BigInt(aId) < BigInt(bId) ? -1 : 1)
  );
}

export function orderPage(
  state: OrderState,
  userId: string,
  { page = 0, size = DEFAULT_PAGE_SIZE, status }: PageQuery & { status?: OrderStatus },
): Page<OrderSummary> {
  if (
    !Number.isInteger(page) ||
    page < 0 ||
    page > 2147483647 ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > MAX_PAGE_SIZE ||
    (status !== undefined && !isOrderStatus(status))
  )
    throw new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Проверьте параметры списка заявок.',
      path: '/api/orders',
    });
  const orders = state.orders
    .filter((o) => o.userId === userId && (!status || o.status === status))
    .sort((a, b) => compare(b.createdAt, b.id, a.createdAt, a.id));
  const counts = new Map<string, number>();
  for (const { orderId, quantity } of state.orderItems)
    counts.set(orderId, (counts.get(orderId) ?? 0) + quantity);
  const content = orders
    .slice(page * size, (page + 1) * size)
    .map(({ id, orderNumber, status, deliveryType, assemblyRequired, totalPrice, createdAt }) => ({
      id,
      orderNumber,
      status,
      deliveryType,
      assemblyRequired,
      totalPrice,
      createdAt,
      itemCount: counts.get(id) ?? 0,
    }));
  return {
    page,
    size,
    content,
    totalElements: orders.length,
    totalPages: Math.ceil(orders.length / size),
  };
}

export function orderHistory(state: OrderState, orderId: string) {
  return state.orderStatusHistory
    .filter((entry) => entry.orderId === orderId)
    .sort((a, b) => compare(a.changedAt, a.id, b.changedAt, b.id))
    .map(({ id, previousStatus, newStatus, changedAt, comment }) => ({
      id,
      previousStatus,
      newStatus,
      changedAt,
      comment,
    }));
}

export function orderDetails(
  state: OrderState,
  { userId: _userId, ...order }: StoredOrder,
): OrderDetails {
  const files = state.orderAttachments.filter((file) => file.orderId === order.id);
  function attachments(itemId: string | null) {
    return files
      .filter((file) => file.orderItemId === itemId)
      .map(({ id, fileName, fileType, fileUrl, uploadedAt }) => ({
        id,
        fileName,
        fileType,
        fileUrl,
        uploadedAt,
      }));
  }
  const items = state.orderItems
    .filter((item) => item.orderId === order.id)
    .map(({ orderId: _orderId, ...item }) => ({
      ...item,
      parameters: state.orderItemParameters
        .filter((p) => p.orderItemId === item.id)
        .map(({ orderItemId: _itemId, ...parameter }) => parameter),
      attachments: attachments(item.id),
    }));
  return { ...order, items, attachments: attachments(null) };
}
