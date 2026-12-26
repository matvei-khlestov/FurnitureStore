import type { OrderStatus } from '../../types/order.types';
import { Badge } from '../ui';
import { ORDER_STATUS_LABELS } from '../../constants/orderStatus';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant="info">{ORDER_STATUS_LABELS[status]}</Badge>;
}
