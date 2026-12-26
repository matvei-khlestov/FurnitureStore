import { useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { ApiError } from '../../services/api/ApiError';
import { orderService } from '../../services/orderService';
import type { CartItem } from '../../types/cart.types';
import type { OrderPriceRequest } from '../../types/order.types';
import { cartTotals } from '../../utils/cart';
import { addressError } from './validation';

export function useOrderCalculation(
  selected: CartItem[],
  address: string | null,
  assemblyRequired: boolean,
  token: string,
) {
  const { expireSession } = useAuth();
  const deliveryAddress = address?.trim() ?? null;
  const request = useMemo(() => {
    if (!selected.length || (deliveryAddress !== null && addressError(deliveryAddress)))
      return null;
    const cartItemIds = selected.map((item) => item.id);
    const options: OrderPriceRequest =
      deliveryAddress === null
        ? { cartItemIds, deliveryType: 'PICKUP', assemblyRequired: false }
        : { cartItemIds, deliveryType: 'DELIVERY', deliveryAddress, assemblyRequired };
    return async (signal: AbortSignal) => {
      if (options.deliveryType === 'DELIVERY') {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 300);
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true },
          );
        });
        signal.throwIfAborted();
      }
      return orderService.calculatePrice(options, token, signal);
    };
  }, [selected, deliveryAddress, assemblyRequired, token]);
  const result = useRequest(request);
  const { error, data } = result;
  useEffect(() => {
    if (error instanceof ApiError && (error.status === 401 || error.code === 'ACCOUNT_DISABLED'))
      expireSession(token);
  }, [error, expireSession, token]);
  const mismatch = data && data.itemsPrice !== cartTotals(selected).totalPrice;
  const fieldErrors =
    error instanceof ApiError
      ? Object.fromEntries(error.fieldErrors.map(({ field, message }) => [field, message]))
      : {};
  const invalid = error instanceof ApiError && (error.status === 404 || error.status === 422);
  return {
    ...result,
    fieldErrors,
    data: mismatch ? undefined : data,
    needsRefresh: !!mismatch || invalid,
  };
}
