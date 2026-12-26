import {
  contacts,
  deliveryErrors,
  validateFiles,
  validateOrder,
} from '../../features/checkout/validation';
import type { FieldError } from '../../types/api.types';
import type { OrderPriceRequest } from '../../types/order.types';
import { cartTotals, checkoutSnapshot } from '../../utils/cart';
import { kopecks, rubles } from '../../utils/money';
import { ApiError } from '../api/ApiError';
import { isId } from '../cartValidation';
import type { OrderService } from '../orderService';
import { sessionUser } from './mockAuth';
import { currentCartItem } from './mockCart';
import { tokenDigest } from './mockCredentials';
import { mockStore } from './mockStore';
import { saveOrder } from './saveOrder';
import type { MockState } from './seed';

const DELIVERY_KOPECKS = 200_000;
const ASSEMBLY_PERCENT = 5;
const PATH = '/api/orders';
// Temporary confirmations live only in this tab. The cart is checked again inside the write lock.
const calculations = new Map<string, { userId: string; signature: string }>();

function outdated() {
  return new ApiError({
    path: PATH,
    status: 409,
    code: 'ORDER_CALCULATION_OUTDATED',
    message:
      'Состав, стоимость или условия заявки изменились. Проверьте новый расчёт и подтвердите оформление ещё раз.',
  });
}

function check(issues: FieldError[]) {
  if (issues.length)
    throw new ApiError({
      path: PATH,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: issues[0].message,
      fieldErrors: issues,
    });
}

function customer(state: MockState, digest: string) {
  const user = sessionUser(state, digest);
  if (user.role !== 'USER')
    throw new ApiError({
      path: PATH,
      status: 403,
      code: 'ACCESS_DENIED',
      message: 'Оформление доступно только покупателям.',
    });
  return user.id;
}

function calculate(state: MockState, userId: string, data: OrderPriceRequest) {
  const ids = data.cartItemIds;
  if (!Array.isArray(ids) || !ids.length || !ids.every(isId) || new Set(ids).size !== ids.length)
    check([{ field: 'cartItemIds', message: 'Выберите позиции корзины без повторов.' }]);
  check(deliveryErrors(data));
  const items = ids.map((id) => currentCartItem(state, userId, id));
  const itemsPrice = cartTotals(items).totalPrice;
  const amount = kopecks(itemsPrice);
  const delivery = data.deliveryType === 'DELIVERY' ? DELIVERY_KOPECKS : 0;
  if (amount >= 1_000_000_000_000) throw new RangeError('Слишком большая сумма заявки.');
  const assembly = data.assemblyRequired ? Math.round((amount * ASSEMBLY_PERCENT) / 100) : 0;
  const total = amount + delivery + assembly;
  if (total >= 1_000_000_000_000) throw new RangeError('Слишком большая сумма заявки.');
  const price = {
    itemsPrice,
    deliveryPrice: rubles(delivery),
    assemblyPrice: rubles(assembly),
    totalPrice: rubles(total),
  };
  const signature = JSON.stringify([
    checkoutSnapshot(items),
    data.deliveryType,
    data.deliveryType === 'DELIVERY' ? data.deliveryAddress.trim() : null,
    data.assemblyRequired,
    price,
  ]);
  return { items, price, signature };
}

function orderError(cause: unknown, path: string, signal?: AbortSignal) {
  if (signal?.aborted) throw cause;
  if (cause instanceof ApiError)
    return new ApiError(
      {
        path,
        status: cause.status,
        code: cause.code,
        message: cause.message,
        fieldErrors: cause.fieldErrors,
      },
      cause,
    );
  if (cause instanceof RangeError)
    return new ApiError(
      { path, status: 422, code: 'INVALID_PRICE', message: cause.message },
      cause,
    );
  return new ApiError(
    {
      path,
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'Не удалось обработать заявку. Попробуйте ещё раз.',
    },
    cause,
  );
}

export const mockOrders: OrderService = {
  demoNotice:
    'Демонстрационный режим. Используйте вымышленные данные. Сохраняются только сведения о файлах. Содержимое файлов не загружается. Скачать их позже нельзя.',
  async calculatePrice(data, token, signal) {
    try {
      const digest = await tokenDigest(token);
      return await mockStore.read((state) => {
        const userId = customer(state, digest);
        const { price, signature } = calculate(state, userId, data);
        const calculationId = crypto.randomUUID();
        // Bound abandoned calculations without persisting addresses or tokens.
        if (calculations.size >= 100) {
          const oldest = calculations.keys().next().value;
          if (oldest) calculations.delete(oldest);
        }
        calculations.set(calculationId, { userId, signature });
        return { ...price, calculationId };
      }, signal);
    } catch (cause) {
      throw orderError(cause, PATH + '/calculate-price', signal);
    }
  },
  async create(data, files, token, signal) {
    try {
      const digest = await tokenDigest(token);
      const errors = await validateFiles(files);
      const order = await mockStore.update((state) => {
        const userId = customer(state, digest);
        const expected = calculations.get(data.calculationId);
        if (!expected || expected.userId !== userId) throw outdated();
        if (
          !Array.isArray(data.items) ||
          data.items.some((item) => !item || !isId(item.cartItemId))
        )
          throw outdated();
        const cartItemIds = data.items.map((item) => item.cartItemId);
        if (Object.keys(files.itemAttachments).some((id) => !cartItemIds.includes(id)))
          check([{ field: 'attachments', message: 'Вложение не относится к выбранным изделиям.' }]);
        let current;
        try {
          current = calculate(state, userId, { ...data, cartItemIds });
        } catch (cause) {
          if (cause instanceof ApiError || cause instanceof RangeError) throw outdated();
          throw cause;
        }
        if (current.signature !== expected.signature) throw outdated();
        check(validateOrder({ ...data, ...contacts(data) }));
        if (errors.length) {
          const { status, code, message } = errors[0];
          throw new ApiError({
            path: PATH,
            status,
            code,
            message,
            fieldErrors: errors.map(({ field, message }) => ({ field, message })),
          });
        }
        return saveOrder(state, userId, data, files, current.items, current.price);
      }, signal);
      calculations.delete(data.calculationId);
      return order;
    } catch (cause) {
      throw orderError(cause, PATH, signal);
    }
  },
};
