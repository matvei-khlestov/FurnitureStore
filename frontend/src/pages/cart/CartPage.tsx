import { useState } from 'react';
import { ArrowLeft, ChevronRight, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { Alert, Badge, Button, Modal, Spinner } from '../../components/ui';
import { CartItemCard } from '../../features/cart/CartItemCard';
import { CartItemEditor } from '../../features/cart/CartItemEditor';
import { CartSummary } from '../../features/cart/CartSummary';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { PATHS } from '../../router/paths';
import type { CartItem } from '../../types/cart.types';
import { formatCount } from '../../utils/formatCount';
import styles from './CartPage.module.css';

function CartContents() {
  const {
    items,
    totalQuantity,
    itemCount,
    pricesChanged,
    pending,
    clearing,
    clear,
    notice,
    dismissNotice,
  } = useCart();
  const [editor, setEditor] = useState<CartItem>();
  const [confirming, setConfirming] = useState(false);
  const [dirty, setDirty] = useState<string[]>([]);
  const editingQuantity = items.some((item) => dirty.includes(item.id));
  function onDirty(id: string, changed: boolean) {
    setDirty((list) =>
      changed ? (list.includes(id) ? list : [...list, id]) : list.filter((key) => key !== id),
    );
  }
  function closeConfirmation() {
    if (!clearing) {
      setConfirming(false);
      dismissNotice();
    }
  }

  return (
    <>
      <div className={styles.title}>
        <h1>Корзина</h1>
        <Badge role="status">{formatCount(totalQuantity, 'изделие', 'изделия', 'изделий')}</Badge>
        {itemCount > 0 && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              dismissNotice();
              setConfirming(true);
            }}
          >
            <Trash2 size={16} aria-hidden="true" />
            Очистить корзину
          </Button>
        )}
      </div>
      {!itemCount ? (
        <div className={styles.feedback}>
          <EmptyState
            icon={<ShoppingBag size={46} strokeWidth={1.4} />}
            title="Ваша корзина пока пуста"
            description="Выберите мебель в каталоге и настройте её по своему вкусу."
            action={
              <Link className={styles.catalog} to={PATHS.catalog}>
                Перейти в каталог
              </Link>
            }
          />
        </div>
      ) : (
        <div className={styles.layout}>
          <section className={styles.items} aria-label="Позиции корзины">
            {pricesChanged && (
              <Alert variant="info">
                Цены некоторых изделий изменились. В корзине указана обновлённая стоимость.
              </Alert>
            )}
            {items.map((item) => (
              <CartItemCard
                key={item.id}
                item={item}
                onEdit={(item) => {
                  dismissNotice();
                  setEditor(item);
                }}
                onDirty={onDirty}
              />
            ))}
            <Link className={styles.back} to={PATHS.catalog}>
              <ArrowLeft size={17} aria-hidden="true" />
              Продолжить покупки
            </Link>
          </section>
          <CartSummary editingQuantity={editingQuantity} />
        </div>
      )}
      {editor && (
        <CartItemEditor
          item={editor}
          onClose={() => {
            dismissNotice();
            setEditor(undefined);
          }}
        />
      )}
      {confirming && (
        <Modal title="Очистить корзину?" open onClose={closeConfirmation}>
          <p>Все позиции будут удалены из корзины. Избранное сохранится.</p>
          {notice && !notice.success && <Alert variant="error">{notice.message}</Alert>}
          <div className={styles.actions}>
            <Button variant="secondary" disabled={clearing} onClick={closeConfirmation}>
              Отмена
            </Button>
            <Button
              variant="danger"
              loading={clearing}
              disabled={pending}
              onClick={async () => {
                if ((await clear()).status === 'success') {
                  setConfirming(false);
                  setDirty([]);
                }
              }}
            >
              Очистить корзину
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function CartPage() {
  const { user } = useAuth();
  const { loading, error, reload } = useCart();
  if (user?.role !== 'USER') return <Navigate to={PATHS.admin} replace />;
  return (
    <>
      <title>Корзина — FurnitureStore</title>
      <nav className={styles.crumbs} aria-label="Хлебные крошки">
        <Link to={PATHS.home}>Главная</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">Корзина</span>
      </nav>
      {loading || error ? (
        <>
          <h1>Корзина</h1>
          <div className={styles.feedback}>
            {loading ? (
              <Spinner label="Загрузка корзины" />
            ) : (
              <>
                <Alert variant="error">{error}</Alert>
                <Button onClick={reload}>Повторить</Button>
              </>
            )}
          </div>
        </>
      ) : (
        <CartContents key={user.id} />
      )}
    </>
  );
}
