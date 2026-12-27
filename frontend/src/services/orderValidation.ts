import { ORDER_STATUS_LABELS } from '../constants/orderStatus';
import type { Page } from '../types/api.types';
import type {
  Order,
  OrderAttachment,
  OrderDetails,
  OrderSummary,
  OrderStatusHistoryEntry,
  OrderStatus,
  OrderPrice,
  OrderPriceRequest,
  CreateOrderRequest,
} from '../types/order.types';
import { kopecks } from '../utils/money';
import { isId, isMoney, isQuantity } from './cartValidation';
import { isPage, uniqueRows } from './catalogValidation';
import { isRow, isText, type Row } from './validation';

export function isOrderResourceId(value: unknown): value is string {
  return isId(value) && value.length <= 19 && BigInt(value) <= 9223372036854775807n;
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && Object.hasOwn(ORDER_STATUS_LABELS, value);
}

export function validAmount(value: unknown): value is number {
  return isMoney(value) && value >= 0 && value < 10_000_000_000;
}

function timestamp(value: unknown) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function orderFields(value: Row): value is Row & { totalPrice: number } {
  return (
    isId(value.id) &&
    typeof value.orderNumber === 'string' &&
    !!value.orderNumber.trim() &&
    value.orderNumber.length <= 50 &&
    isOrderStatus(value.status) &&
    typeof value.assemblyRequired === 'boolean' &&
    (value.deliveryType === 'DELIVERY' ||
      (value.deliveryType === 'PICKUP' && !value.assemblyRequired)) &&
    validAmount(value.totalPrice) &&
    timestamp(value.createdAt)
  );
}

export function isOrderPage(value: unknown): value is Page<OrderSummary> {
  return (
    isPage(value) &&
    value.content.every(
      (row) =>
        isOrderResourceId(row.id) &&
        orderFields(row) &&
        typeof row.itemCount === 'number' &&
        Number.isSafeInteger(row.itemCount) &&
        row.itemCount > 0,
    )
  );
}

export function isOrder(value: unknown): value is Order {
  return (
    isRow(value) &&
    orderFields(value) &&
    typeof value.customerName === 'string' &&
    !!value.customerName.trim() &&
    typeof value.customerPhone === 'string' &&
    !!value.customerPhone.trim() &&
    typeof value.customerEmail === 'string' &&
    !!value.customerEmail.trim() &&
    ((value.deliveryType === 'PICKUP' &&
      value.deliveryAddress === null &&
      value.deliveryPrice === 0) ||
      (value.deliveryType === 'DELIVERY' &&
        typeof value.deliveryAddress === 'string' &&
        !!value.deliveryAddress.trim())) &&
    (value.assemblyRequired || value.assemblyPrice === 0) &&
    validAmount(value.deliveryPrice) &&
    validAmount(value.assemblyPrice) &&
    kopecks(value.totalPrice) >= kopecks(value.deliveryPrice) + kopecks(value.assemblyPrice) &&
    isText(value.comment) &&
    isText(value.rejectionReason) &&
    timestamp(value.updatedAt)
  );
}

export function itemFields(row: Row) {
  return (
    isId(row.productId) &&
    typeof row.productName === 'string' &&
    typeof row.materialName === 'string' &&
    typeof row.colorName === 'string' &&
    isQuantity(row.quantity) &&
    validAmount(row.unitPrice) &&
    validAmount(row.totalPrice) &&
    isText(row.comment)
  );
}

export function parameterFields(row: Row) {
  return (
    typeof row.parameterName === 'string' &&
    typeof row.parameterValue === 'string' &&
    isText(row.unit) &&
    isMoney(row.priceModifier)
  );
}

export function attachmentFields(row: Row) {
  return (
    typeof row.fileName === 'string' &&
    typeof row.fileType === 'string' &&
    typeof row.fileUrl === 'string' &&
    timestamp(row.uploadedAt)
  );
}

export function historyFields(row: Row) {
  return (
    (row.previousStatus === null || isOrderStatus(row.previousStatus)) &&
    isOrderStatus(row.newStatus) &&
    isText(row.comment) &&
    timestamp(row.changedAt)
  );
}

function attachments(value: unknown) {
  return uniqueRows(value) && value.every((row) => isId(row.id) && attachmentFields(row));
}

export function isOrderDetails(value: unknown): value is OrderDetails {
  return (
    isRow(value) &&
    isOrder(value) &&
    attachments(value.attachments) &&
    uniqueRows(value.items) &&
    value.items.length > 0 &&
    value.items.every(
      (item) =>
        isId(item.id) &&
        itemFields(item) &&
        uniqueRows(item.parameters) &&
        item.parameters.every((row) => isId(row.id) && parameterFields(row)) &&
        attachments(item.attachments),
    )
  );
}

export function isOrderHistory(value: unknown): value is OrderStatusHistoryEntry[] {
  return uniqueRows(value) && value.every((row) => isId(row.id) && historyFields(row));
}

export function isOrderAttachments(value: unknown, orderId: string): value is OrderAttachment[] {
  return (
    uniqueRows(value) &&
    value.every(
      (row) =>
        isOrderResourceId(row.id) &&
        row.orderId === orderId &&
        (row.orderItemId === null || isId(row.orderItemId)) &&
        attachmentFields(row),
    )
  );
}

export function validPriceResponse(
  value: unknown,
  request: OrderPriceRequest,
): value is OrderPrice {
  return (
    isRow(value) &&
    typeof value.calculationId === 'string' &&
    !!value.calculationId.trim() &&
    validAmount(value.itemsPrice) &&
    validAmount(value.deliveryPrice) &&
    validAmount(value.assemblyPrice) &&
    validAmount(value.totalPrice) &&
    (request.deliveryType === 'DELIVERY' || value.deliveryPrice === 0) &&
    (request.assemblyRequired || value.assemblyPrice === 0) &&
    kopecks(value.totalPrice) ===
      kopecks(value.itemsPrice) + kopecks(value.deliveryPrice) + kopecks(value.assemblyPrice)
  );
}

export function validCreatedOrder(value: unknown, request: CreateOrderRequest): value is Order {
  return (
    isOrder(value) &&
    value.status === 'PENDING' &&
    value.rejectionReason === null &&
    value.deliveryType === request.deliveryType &&
    value.deliveryAddress === (request.deliveryAddress?.trim() ?? null) &&
    value.assemblyRequired === request.assemblyRequired &&
    /^FS-\d{4}-\d{6}$/.test(value.orderNumber)
  );
}
