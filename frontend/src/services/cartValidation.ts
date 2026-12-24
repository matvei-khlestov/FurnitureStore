import type { Cart, CartItem, CartItemParameter } from '../types/cart.types';
import { kopecks } from '../utils/money';
import { uniqueRows } from './catalogValidation';
import { hasDates, isRow, isText } from './validation';

export function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9]\d*$/.test(value);
}

export function isQuantity(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= 2147483647
  );
}

export function validQuantityInput(value: string) {
  return /^\d+$/.test(value) && isQuantity(Number(value));
}

export function isMoney(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(Math.round(value * 100)) &&
    Math.round(value * 100) / 100 === value
  );
}

function isParameter(value: unknown): value is CartItemParameter {
  return (
    isRow(value) &&
    isId(value.parameterId) &&
    isId(value.parameterValueId) &&
    typeof value.name === 'string' &&
    typeof value.value === 'string' &&
    isText(value.unit) &&
    isMoney(value.priceModifier)
  );
}

export function isCartItem(value: unknown): value is CartItem {
  return (
    isRow(value) &&
    isId(value.id) &&
    isId(value.productId) &&
    isId(value.materialId) &&
    isId(value.colorId) &&
    typeof value.productName === 'string' &&
    isText(value.imageUrl) &&
    typeof value.materialName === 'string' &&
    typeof value.colorName === 'string' &&
    typeof value.isAvailable === 'boolean' &&
    ((value.colorHexCode === null && !value.isAvailable) ||
      (typeof value.colorHexCode === 'string' && /^#[0-9a-f]{6}$/i.test(value.colorHexCode))) &&
    isQuantity(value.quantity) &&
    isMoney(value.calculatedPrice) &&
    value.calculatedPrice >= 0 &&
    isMoney(value.totalPrice) &&
    kopecks(value.totalPrice) === kopecks(value.calculatedPrice) * value.quantity &&
    uniqueRows(value.parameters, 'parameterId') &&
    uniqueRows(value.parameters, 'parameterValueId') &&
    value.parameters.every(isParameter) &&
    hasDates(value) &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    Number.isFinite(Date.parse(value.updatedAt))
  );
}

export function isCart(value: unknown): value is Cart {
  if (
    !isRow(value) ||
    !uniqueRows(value.items) ||
    !isMoney(value.totalPrice) ||
    !Number.isSafeInteger(value.totalQuantity)
  )
    return false;
  let quantity = 0;
  let amount = 0;
  for (const item of value.items) {
    if (!isCartItem(item)) return false;
    quantity += item.quantity;
    amount += kopecks(item.totalPrice);
  }
  return value.totalQuantity === quantity && kopecks(value.totalPrice) === amount;
}
