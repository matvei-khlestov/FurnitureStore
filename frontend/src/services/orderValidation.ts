import { ORDER_STATUS_LABELS } from '../constants/orderStatus';
import type {
  Order,
  OrderStatus,
  OrderPrice,
  OrderPriceRequest,
  CreateOrderRequest,
} from '../types/order.types';
import { kopecks } from '../utils/money';
import { isId, isMoney } from './cartValidation';
import { hasDates, isRow, isText } from './validation';

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && Object.hasOwn(ORDER_STATUS_LABELS, value);
}

export function validAmount(value: unknown): value is number {
  return isMoney(value) && value >= 0 && value < 10_000_000_000;
}

export function isOrder(value: unknown): value is Order {
  return (
    isRow(value) &&
    isId(value.id) &&
    typeof value.orderNumber === 'string' &&
    !!value.orderNumber.trim() &&
    value.orderNumber.length <= 50 &&
    isOrderStatus(value.status) &&
    typeof value.customerName === 'string' &&
    !!value.customerName.trim() &&
    typeof value.customerPhone === 'string' &&
    !!value.customerPhone.trim() &&
    typeof value.customerEmail === 'string' &&
    !!value.customerEmail.trim() &&
    ((value.deliveryType === 'PICKUP' &&
      !value.assemblyRequired &&
      value.deliveryAddress === null &&
      value.deliveryPrice === 0) ||
      (value.deliveryType === 'DELIVERY' &&
        typeof value.deliveryAddress === 'string' &&
        !!value.deliveryAddress.trim())) &&
    typeof value.assemblyRequired === 'boolean' &&
    (value.assemblyRequired || value.assemblyPrice === 0) &&
    validAmount(value.deliveryPrice) &&
    validAmount(value.assemblyPrice) &&
    validAmount(value.totalPrice) &&
    kopecks(value.totalPrice) >= kopecks(value.deliveryPrice) + kopecks(value.assemblyPrice) &&
    isText(value.comment) &&
    isText(value.rejectionReason) &&
    hasDates(value) &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    Number.isFinite(Date.parse(value.updatedAt))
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
