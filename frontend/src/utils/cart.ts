import type { Cart, CartItem } from '../types/cart.types';
import type { ProductConfiguration } from '../types/product.types';
import { kopecks, rubles } from './money';

export function itemConfiguration(item: CartItem): ProductConfiguration {
  const { materialId, colorId, quantity, parameters } = item;
  return {
    materialId,
    colorId,
    quantity,
    parameterValueIds: parameters.map((p) => p.parameterValueId),
  };
}

export function cartTotals(items: CartItem[]): Cart {
  let totalQuantity = 0;
  let amount = 0;
  for (const item of items) {
    totalQuantity += item.quantity;
    amount += kopecks(item.totalPrice);
  }
  if (!Number.isSafeInteger(totalQuantity))
    throw new RangeError('Слишком большое количество изделий.');
  return { items, totalQuantity, totalPrice: rubles(amount) };
}

export const DUPLICATE_CONFIGURATION =
  'Изделие с такой конфигурацией уже находится в корзине. Вы можете изменить его количество';

export function sameConfiguration(first: ProductConfiguration, second: ProductConfiguration) {
  const ids = second.parameterValueIds.toSorted();
  return (
    first.materialId === second.materialId &&
    first.colorId === second.colorId &&
    first.parameterValueIds.length === second.parameterValueIds.length &&
    first.parameterValueIds.toSorted().every((id, index) => id === ids[index])
  );
}

// An ID can be reused after a cart row has been removed.
export function selectionKey(item: CartItem) {
  return item.id + ':' + item.createdAt;
}

// The price endpoint returns totals only. Equal totals need not mean equal configurations.
export function checkoutSnapshot(items: CartItem[]) {
  return items
    .toSorted((a, b) => a.id.localeCompare(b.id))
    .map((item) => [
      item.id,
      item.createdAt,
      item.isAvailable,
      item.productId,
      item.productName,
      item.materialId,
      item.materialName,
      item.colorId,
      item.colorName,
      item.colorHexCode,
      item.quantity,
      item.calculatedPrice,
      item.parameters
        .toSorted((a, b) => a.parameterId.localeCompare(b.parameterId))
        .map((p) => [p.parameterId, p.parameterValueId, p.name, p.value, p.unit, p.priceModifier]),
    ]);
}
