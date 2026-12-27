import { useCallback } from 'react';
import { Package } from 'lucide-react';
import { Alert, Card } from '../../components/ui';
import { ORDER_STATUS_LABELS } from '../../constants/orderStatus';
import { useRequest } from '../../hooks/useRequest';
import { orderService } from '../../services/orderService';
import type { OrderDetails } from '../../types/order.types';
import { formatPrice } from '../../utils/formatPrice';
import { kopecks, rubles } from '../../utils/money';
import { CartPriceBreakdown } from '../cart/CartSummary';
import summary from '../cart/CartSummary.module.css';
import { OrderAttachments } from './OrderAttachments';
import { OrderFeedback, OrderTime } from './OrderFeedback';
import styles from './Orders.module.css';

export function OrderInformation({ order, token }: { order: OrderDetails; token: string }) {
  const attachments = useRequest(
    useCallback(
      (signal: AbortSignal) => orderService.getAttachments(order.id, token, signal),
      [order.id, token],
    ),
  );
  const files = attachments.data ?? [];
  return (
    <div className={styles.stack}>
      <Card className={styles.block}>
        <h2>Состав заявки</h2>
        {order.items.map((item) => (
          <article key={item.id} className={styles.item}>
            <h3>
              <Package size={22} aria-hidden="true" />
              {item.productName}
            </h3>
            <dl className={styles.facts}>
              <div>
                <dt>Материал</dt>
                <dd>{item.materialName}</dd>
              </div>
              <div>
                <dt>Цвет</dt>
                <dd>{item.colorName}</dd>
              </div>
              {item.parameters.map((p) => (
                <div key={p.id}>
                  <dt>{p.parameterName}</dt>
                  <dd>
                    {p.parameterValue} {p.unit}
                  </dd>
                </div>
              ))}
            </dl>
            <div className={styles.row}>
              <span>
                {item.quantity} шт. × {formatPrice(item.unitPrice)}
              </span>
              <strong>{formatPrice(item.totalPrice)}</strong>
            </div>
            {item.comment && (
              <div>
                <strong>Комментарий к изделию</strong>
                <p className={styles.comment}>{item.comment}</p>
              </div>
            )}
            <OrderAttachments files={files} itemId={item.id} token={token} />
          </article>
        ))}
      </Card>
      <Card className={styles.block}>
        <h2>Контактные данные</h2>
        <dl className={styles.facts}>
          <div>
            <dt>Имя</dt>
            <dd>{order.customerName}</dd>
          </div>
          <div>
            <dt>Электронная почта</dt>
            <dd>{order.customerEmail}</dd>
          </div>
          <div>
            <dt>Телефон</dt>
            <dd>{order.customerPhone}</dd>
          </div>
        </dl>
      </Card>
      <Card className={styles.block}>
        <h2>Получение и сборка</h2>
        <dl className={styles.facts}>
          <div>
            <dt>Способ получения</dt>
            <dd>{order.deliveryType === 'DELIVERY' ? 'Доставка' : 'Самовывоз'}</dd>
          </div>
          {order.deliveryType === 'DELIVERY' && (
            <div>
              <dt>Адрес доставки</dt>
              <dd className={styles.comment}>{order.deliveryAddress}</dd>
            </div>
          )}
          <div>
            <dt>Сборка</dt>
            <dd>{order.assemblyRequired ? 'Требуется' : 'Не требуется'}</dd>
          </div>
        </dl>
      </Card>
      {(order.comment || !attachments.data || files.length > 0) && (
        <Card className={styles.block}>
          <h2>Комментарии и вложения</h2>
          {order.comment && (
            <div>
              <strong>Общий комментарий</strong>
              <p className={styles.comment}>{order.comment}</p>
            </div>
          )}
          {!attachments.data && <OrderFeedback {...attachments} subject="вложения" />}
          <OrderAttachments files={files} itemId={null} token={token} />
          {files.length > 0 && orderService.downloadNotice && (
            <Alert>{orderService.downloadNotice}</Alert>
          )}
        </Card>
      )}
    </div>
  );
}

export function OrderTotal({ order }: { order: OrderDetails }) {
  const itemsPrice = rubles(order.items.reduce((sum, item) => sum + kopecks(item.totalPrice), 0));
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <section className={summary.summary + ' ' + styles.total}>
      <h2>Стоимость заявки</h2>
      <CartPriceBreakdown
        itemCount={order.items.length}
        totalQuantity={quantity}
        itemsPrice={itemsPrice}
        totalPrice={order.totalPrice}
      >
        <div>
          <dt>Доставка</dt>
          <dd>{formatPrice(order.deliveryPrice)}</dd>
        </div>
        <div>
          <dt>Сборка</dt>
          <dd>{formatPrice(order.assemblyPrice)}</dd>
        </div>
      </CartPriceBreakdown>
      <p>
        Стоимость предварительная. Окончательную сумму согласуем с вами после рассмотрения заявки.
      </p>
    </section>
  );
}

export function OrderStatusHistory({ id, token }: { id: string; token: string }) {
  const result = useRequest(
    useCallback((signal: AbortSignal) => orderService.getHistory(id, token, signal), [id, token]),
  );
  return (
    <Card className={styles.block}>
      <h2>История статусов</h2>
      {!result.data ? (
        <OrderFeedback {...result} subject="историю статусов" />
      ) : result.data.length === 0 ? (
        <p>Нет записей об изменении статуса.</p>
      ) : (
        <ol className={styles.history}>
          {result.data.map((entry) => (
            <li key={entry.id}>
              {entry.previousStatus && <span>{ORDER_STATUS_LABELS[entry.previousStatus]} → </span>}
              <strong>{ORDER_STATUS_LABELS[entry.newStatus]}</strong>
              <OrderTime value={entry.changedAt} />
              {entry.comment && <p className={styles.comment}>{entry.comment}</p>}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
