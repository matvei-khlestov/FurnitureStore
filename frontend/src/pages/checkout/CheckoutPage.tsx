import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, CircleCheck, ShoppingBag } from 'lucide-react';
import { generatePath, Link, Navigate } from 'react-router-dom';
import button from '../../components/ui/Button.module.css';
import { EmptyState } from '../../components/common/EmptyState';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { Alert, Button, Spinner } from '../../components/ui';
import { CheckoutForm } from '../../features/checkout/CheckoutForm';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { PATHS } from '../../router/paths';
import type { Order } from '../../types/order.types';
import type { User } from '../../types/user.types';
import { formatPrice } from '../../utils/formatPrice';
import styles from '../cart/CartPage.module.css';
import success from './CheckoutPage.module.css';

function Confirmation({ order }: { order: Order }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <section className={success.confirmation}>
      <CircleCheck size={56} strokeWidth={1.4} aria-hidden="true" />
      <h1 ref={heading} tabIndex={-1}>
        Заявка успешно оформлена
      </h1>
      <strong>№ {order.orderNumber}</strong>
      <OrderStatusBadge status={order.status} />
      <p>
        Предварительная стоимость <strong>{formatPrice(order.totalPrice)}</strong>
      </p>
      <p>
        После рассмотрения заявки с вами свяжутся для согласования стоимости и сроков изготовления.
      </p>
      <div className={success.links}>
        <Link to={generatePath(PATHS.order, { orderId: order.id })} className={styles.catalog}>
          Подробнее о заявке
        </Link>
        <Link to={PATHS.orders} className={button.button + ' ' + button.secondary}>
          Мои заявки
        </Link>
      </div>
      <Link to={PATHS.catalog}>Продолжить покупки</Link>
    </section>
  );
}

function Contents({ user, token }: { user: User; token: string }) {
  const { loading, error, reload, items, pending } = useCart();
  // On client-side navigation the header may already have a cached cart.
  const [cachedItems] = useState(loading || error ? null : items);
  const checkCart = cachedItems === items && !error;
  useEffect(() => {
    if (checkCart && !pending) {
      reload();
    }
  }, [checkCart, pending, reload]);
  const [editing, setEditing] = useState(false);
  const [order, setOrder] = useState<Order>();
  if (order) return <Confirmation order={order} />;
  return (
    <>
      <div className={success.title}>
        <h1>Оформление заявки</h1>
      </div>
      <Link to={PATHS.cart} className={styles.back + ' ' + success.back}>
        <ArrowLeft size={17} aria-hidden="true" />
        Вернуться в корзину
      </Link>
      {checkCart || loading || error || (!items.length && !editing) ? (
        <div className={styles.feedback}>
          {checkCart || loading ? (
            <Spinner label="Загрузка корзины" />
          ) : error ? (
            <>
              <Alert variant="error">{error}</Alert>
              <Button onClick={reload}>Повторить</Button>
            </>
          ) : (
            <EmptyState
              icon={<ShoppingBag size={46} strokeWidth={1.4} />}
              title="Ваша корзина пока пуста"
              description="Добавьте изделия в корзину, чтобы оформить заявку."
              action={
                <Link className={styles.catalog} to={PATHS.catalog}>
                  Перейти в каталог
                </Link>
              }
            />
          )}
        </div>
      ) : (
        <CheckoutForm
          user={user}
          token={token}
          onSuccess={setOrder}
          onConflict={() => setEditing(true)}
        />
      )}
    </>
  );
}

export function CheckoutPage() {
  const { user, accessToken } = useAuth();
  if (user?.role !== 'USER' || !accessToken) return <Navigate to={PATHS.admin} replace />;
  return (
    <>
      <title>Оформление заявки — FurnitureStore</title>
      <nav className={styles.crumbs} aria-label="Хлебные крошки">
        <Link to={PATHS.home}>Главная</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link to={PATHS.cart}>Корзина</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">Оформление заявки</span>
      </nav>
      <Contents key={user.id} user={user} token={accessToken} />
    </>
  );
}
