import type {
  Order,
  OrderAttachment,
  OrderItem,
  OrderItemParameter,
  OrderStatusHistoryEntry,
} from '../../types/order.types';
import { isId } from '../cartValidation';
import {
  isOrder,
  itemFields,
  parameterFields,
  attachmentFields,
  historyFields,
} from '../orderValidation';
import { isRow, type Row } from '../validation';

interface StoredOrder extends Order {
  userId: string;
}
interface StoredItem extends Omit<OrderItem, 'parameters' | 'attachments'> {
  orderId: string;
}
interface StoredParameter extends OrderItemParameter {
  orderItemId: string;
}
interface StoredHistory extends OrderStatusHistoryEntry {
  orderId: string;
  changedBy: string;
}

export interface OrderState {
  orders: StoredOrder[];
  orderItems: StoredItem[];
  orderItemParameters: StoredParameter[];
  orderAttachments: OrderAttachment[];
  orderStatusHistory: StoredHistory[];
}

type SavedOrders = Partial<Record<keyof OrderState, unknown>>;

function records<T extends { id: string }>(source: unknown, valid: (row: Row) => boolean): T[] {
  if (!Array.isArray(source)) return [];
  const ids = new Set<string>();
  return source.filter((row: unknown): row is T => {
    if (!isRow(row) || !isId(row.id) || ids.has(row.id) || !valid(row)) return false;
    ids.add(row.id);
    return true;
  });
}

// Historical labels and prices belong to the order, independent of the current catalog.
export function readOrders(saved: SavedOrders): OrderState {
  const orders = records<StoredOrder>(saved.orders, (r) => isId(r.userId) && isOrder(r));
  const orderIds = new Set(orders.map((o) => o.id));
  const belongs = (r: Row) => isId(r.orderId) && orderIds.has(r.orderId);
  const orderItems = records<StoredItem>(saved.orderItems, (r) => belongs(r) && itemFields(r));
  const owners = new Map(orderItems.map((i) => [i.id, i.orderId]));
  return {
    orders,
    orderItems,
    orderItemParameters: records(
      saved.orderItemParameters,
      (r) => isId(r.orderItemId) && owners.has(r.orderItemId) && parameterFields(r),
    ),
    orderAttachments: records(
      saved.orderAttachments,
      (r) =>
        belongs(r) &&
        (r.orderItemId === null ||
          (isId(r.orderItemId) && owners.get(r.orderItemId) === r.orderId)) &&
        attachmentFields(r),
    ),
    orderStatusHistory: records(
      saved.orderStatusHistory,
      (r) => belongs(r) && isId(r.changedBy) && historyFields(r),
    ),
  };
}

export function validOrders(saved: SavedOrders) {
  const records = readOrders(saved);
  const keys: (keyof OrderState)[] = [
    'orders',
    'orderItems',
    'orderItemParameters',
    'orderAttachments',
    'orderStatusHistory',
  ];
  return keys.every(
    (key) => Array.isArray(saved[key]) && saved[key].length === records[key].length,
  );
}
