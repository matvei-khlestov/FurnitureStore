import {
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Clock,
  Eye,
  Hammer,
  PackageCheck,
  Truck,
} from 'lucide-react';
import type { ComponentProps } from 'react';
import type { OrderStatus } from '../../types/order.types';
import { Badge } from '../ui';
import { ORDER_STATUS_LABELS } from '../../constants/orderStatus';
import styles from './OrderStatusBadge.module.css';

const STATUS_DISPLAY = {
  PENDING: ['info', Clock],
  UNDER_REVIEW: ['info', Eye],
  CONFIRMED: ['success', ClipboardCheck],
  IN_PRODUCTION: ['warning', Hammer],
  READY: ['success', PackageCheck],
  PICKED_UP: ['success', CircleCheck],
  DELIVERED: ['success', Truck],
  REJECTED: ['error', CircleX],
  CANCELLED: ['neutral', CircleX],
} satisfies Record<OrderStatus, [ComponentProps<typeof Badge>['variant'], typeof Clock]>;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const [variant, Icon] = STATUS_DISPLAY[status];
  return (
    <Badge variant={variant} className={styles.status}>
      <Icon aria-hidden="true" size={15} />
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}
