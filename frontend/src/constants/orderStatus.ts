import type { OrderStatus } from '../types/order.types';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Создана',
  UNDER_REVIEW: 'На рассмотрении',
  CONFIRMED: 'Принята',
  IN_PRODUCTION: 'В производстве',
  READY: 'Готова',
  PICKED_UP: 'Выдана',
  DELIVERED: 'Доставлена',
  REJECTED: 'Отклонена',
  CANCELLED: 'Отменена',
};

export const CANCELLATION_COMMENT = 'Заявка отменена покупателем';

export function canCancelOrder(status: OrderStatus) {
  return status === 'PENDING' || status === 'UNDER_REVIEW' || status === 'CONFIRMED';
}
