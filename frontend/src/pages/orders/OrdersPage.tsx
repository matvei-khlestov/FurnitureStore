import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ChevronRight, ClipboardList, Store, Truck } from 'lucide-react';
import { generatePath, Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { Card } from '../../components/ui';
import button from '../../components/ui/Button.module.css';
import { Pagination } from '../../features/catalog/CatalogPagination';
import { readNumber } from '../../features/catalog/catalogQuery';
import { OrderFeedback, OrderTime } from '../../features/orders/OrderFeedback';
import styles from '../../features/orders/Orders.module.css';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { PATHS } from '../../router/paths';
import { orderService } from '../../services/orderService';
import type { OrderSummary } from '../../types/order.types';
import { formatCount } from '../../utils/formatCount';
import { formatPrice } from '../../utils/formatPrice';
import layout from '../cart/CartPage.module.css';
import { OrderDetailsPage } from './OrderDetailsPage';

function listUrl(page: number) {
  return PATHS.orders + (page ? '?page=' + page : '');
}

function OrderCard({ order, page }: { order: OrderSummary; page: number }) {
  const delivery = order.deliveryType === 'DELIVERY';
  const Icon = delivery ? Truck : Store;
  return (
    <Card className={styles.card}>
      <div>
        <h2>№ {order.orderNumber}</h2>
        <OrderTime value={order.createdAt} />
      </div>
      <div>
        <OrderStatusBadge status={order.status} />
        <p className={styles.method}>
          <Icon aria-hidden="true" size={16} />
          {delivery ? 'Доставка' : 'Самовывоз'}
        </p>
      </div>
      <div>
        <span>{formatCount(order.itemCount, 'изделие', 'изделия', 'изделий')}</span>
        <strong>
          <span>Предварительно</span> {formatPrice(order.totalPrice)}
        </strong>
      </div>
      <Link
        className={button.button + ' ' + button.secondary}
        aria-label={'Подробнее о заявке ' + order.orderNumber}
        to={generatePath(PATHS.order, { orderId: order.id })}
        state={{ page }}
      >
        Подробнее <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </Card>
  );
}

function OrderList({ token, page }: { token: string; page: number }) {
  const result = useRequest(
    useCallback(
      (signal: AbortSignal) => orderService.getAll({ page, size: 10 }, token, signal),
      [page, token],
    ),
  );
  const { data } = result;
  if (!data)
    return (
      <div className={layout.feedback}>
        <OrderFeedback {...result} subject="заявки" />
      </div>
    );
  if (page > 0 && page >= data.totalPages)
    return <Navigate replace to={listUrl(Math.max(0, data.totalPages - 1))} />;
  if (!data.content.length)
    return (
      <div className={layout.feedback}>
        <EmptyState
          icon={<ClipboardList size={46} strokeWidth={1.4} />}
          title="У вас пока нет заявок"
          description="Выберите мебель в каталоге, настройте её параметры и оформите заявку на изготовление"
          action={
            <Link className={layout.catalog} to={PATHS.catalog}>
              Перейти в каталог
            </Link>
          }
        />
      </div>
    );
  return (
    <>
      <ul className={styles.stack}>
        {data.content.map((order) => (
          <li key={order.id}>
            <OrderCard order={order} page={page} />
          </li>
        ))}
      </ul>
      <Pagination
        label="Страницы заявок"
        headingId="orders-heading"
        pageUrl={listUrl}
        page={data.page}
        totalPages={data.totalPages}
      />
    </>
  );
}

function previousPage(state: unknown) {
  return state &&
    typeof state === 'object' &&
    'page' in state &&
    typeof state.page === 'number' &&
    Number.isSafeInteger(state.page) &&
    state.page > 0
    ? state.page
    : 0;
}

export function OrdersPage() {
  const { user, accessToken } = useAuth();
  const { orderId } = useParams();
  const { search, state } = useLocation();
  const [revision, setRevision] = useState(0);
  const userId = user?.role === 'USER' ? user.id : undefined;
  useEffect(() => {
    if (userId)
      return orderService.watchOrders?.(userId, orderId, () => setRevision((value) => value + 1));
  }, [userId, orderId]);
  if (!userId || !accessToken) return <Navigate replace to={PATHS.admin} />;
  const page = readNumber(new URLSearchParams(search).get('page'), 0, 2147483647);
  if (!orderId && PATHS.orders + search !== listUrl(page))
    return <Navigate replace to={listUrl(page)} />;
  const back = listUrl(previousPage(state));
  const key = accessToken + ':' + revision;
  return (
    <>
      <title>
        {orderId ? 'Подробности заявки — FurnitureStore' : 'Мои заявки — FurnitureStore'}
      </title>
      <nav className={layout.crumbs} aria-label="Хлебные крошки">
        <Link to={PATHS.home}>Главная</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link to={PATHS.profile}>Личный кабинет</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {orderId ? (
          <>
            <Link to={back}>Мои заявки</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">Подробности заявки</span>
          </>
        ) : (
          <span aria-current="page">Мои заявки</span>
        )}
      </nav>
      {orderId ? (
        <OrderDetailsPage key={key + ':' + orderId} id={orderId} token={accessToken} back={back} />
      ) : (
        <>
          <h1 id="orders-heading" tabIndex={-1}>
            Мои заявки
          </h1>
          <p className={styles.intro}>
            Здесь вы можете отслеживать статус своих заявок на изготовление мебели и просматривать
            подробную информацию о них.
          </p>
          <OrderList key={key} token={accessToken} page={page} />
        </>
      )}
    </>
  );
}
