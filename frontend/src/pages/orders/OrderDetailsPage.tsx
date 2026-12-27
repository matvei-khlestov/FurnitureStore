import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { Alert } from '../../components/ui';
import { canCancelOrder } from '../../constants/orderStatus';
import { CancelOrderDialog } from '../../features/orders/CancelOrderDialog';
import { OrderFeedback, OrderTime } from '../../features/orders/OrderFeedback';
import {
  OrderInformation,
  OrderStatusHistory,
  OrderTotal,
} from '../../features/orders/OrderInformation';
import styles from '../../features/orders/Orders.module.css';
import { useRequest } from '../../hooks/useRequest';
import { ApiError } from '../../services/api/ApiError';
import { isOrderResourceId } from '../../services/orderValidation';
import { orderService } from '../../services/orderService';
import type { Order } from '../../types/order.types';
import layout from '../cart/CartPage.module.css';

type CancellationResult = Pick<Order, 'status' | 'updatedAt'> | { warning: string };

interface Props {
  id: string;
  token: string;
  back: string;
}

export function OrderDetailsPage({ id, token, back }: Props) {
  const load = useCallback(
    (signal: AbortSignal) => orderService.getById(id, token, signal),
    [id, token],
  );
  const valid = isOrderResourceId(id);
  const result = useRequest(valid ? load : null);
  const [outcome, setOutcome] = useState<CancellationResult>();
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    notice.current?.focus();
  }, [outcome]);
  const cancelled = outcome && 'status' in outcome ? outcome : undefined;
  const order = result.data && cancelled ? { ...result.data, ...cancelled } : result.data;
  const missing = !valid || (result.error instanceof ApiError && result.error.status === 404);

  function failed(error: unknown) {
    setOutcome({
      warning:
        error instanceof ApiError && error.code === 'ORDER_CANNOT_BE_CANCELLED'
          ? 'Статус заявки изменился. В текущем статусе отмена недоступна.'
          : 'Не удалось подтвердить отмену. Проверьте актуальный статус заявки.',
    });
    result.retry();
  }
  return (
    <div className={styles.stack}>
      <Link to={back} className={layout.back}>
        <ArrowLeft size={17} aria-hidden="true" />
        Вернуться к списку заявок
      </Link>
      {outcome ? (
        <div ref={notice} tabIndex={-1}>
          <Alert variant={cancelled ? 'success' : 'warning'}>
            {'warning' in outcome ? outcome.warning : 'Заявка успешно отменена'}
          </Alert>
        </div>
      ) : null}
      {order ? (
        <>
          <div>
            <div className={styles.row}>
              <h1>Заявка № {order.orderNumber}</h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className={styles.dates}>
              <span>
                Оформлена <OrderTime value={order.createdAt} />
              </span>
              <span>
                Обновлена <OrderTime value={order.updatedAt} />
              </span>
            </div>
          </div>
          {order.status === 'REJECTED' && order.rejectionReason && (
            <Alert variant="error">
              <strong>Причина отклонения</strong>
              <p className={styles.comment}>{order.rejectionReason}</p>
            </Alert>
          )}
          <div className={layout.layout}>
            <OrderInformation order={order} token={token} />
            <div className={styles.stack}>
              <OrderTotal order={order} />
              <OrderStatusHistory key={order.status} id={id} token={token} />
              {canCancelOrder(order.status) && (
                <CancelOrderDialog
                  id={id}
                  token={token}
                  onSuccess={({ status, updatedAt }) => setOutcome({ status, updatedAt })}
                  onFailure={failed}
                />
              )}
            </div>
          </div>
        </>
      ) : (
        <>
          <h1>{missing ? 'Заявка не найдена' : 'Подробности заявки'}</h1>
          {!missing && <OrderFeedback {...result} subject="заявку" />}
        </>
      )}
    </div>
  );
}
