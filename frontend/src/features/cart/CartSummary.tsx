import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui';
import { useCart } from '../../hooks/useCart';
import { PATHS } from '../../router/paths';
import { formatPrice } from '../../utils/formatPrice';
import styles from './CartSummary.module.css';

interface BreakdownProps {
  itemCount: number;
  totalQuantity: number;
  itemsPrice: number | undefined;
  totalPrice: number | undefined;
  children?: ReactNode;
}

export function CartPriceBreakdown({
  itemCount,
  totalQuantity,
  itemsPrice,
  totalPrice,
  children,
}: BreakdownProps) {
  return (
    <dl aria-live="polite">
      <div>
        <dt>Позиций</dt>
        <dd>{itemCount}</dd>
      </div>
      <div>
        <dt>Всего изделий</dt>
        <dd>{totalQuantity}</dd>
      </div>
      <div>
        <dt>Стоимость изделий</dt>
        <dd>{itemsPrice === undefined ? '—' : formatPrice(itemsPrice)}</dd>
      </div>
      {children}
      <div className={styles.total}>
        <dt>Итого</dt>
        <dd>{totalPrice === undefined ? '—' : formatPrice(totalPrice)}</dd>
      </div>
    </dl>
  );
}

export function CartSummary({ editingQuantity }: { editingQuantity: boolean }) {
  const { totalPrice, totalQuantity, itemCount, items, pending } = useCart();
  const navigate = useNavigate();
  const unavailable = items.some((item) => !item.isAvailable);
  return (
    <aside className={styles.summary} aria-label="Итого по корзине">
      <h2>Ваша корзина</h2>
      <CartPriceBreakdown
        itemCount={itemCount}
        totalQuantity={totalQuantity}
        itemsPrice={totalPrice}
        totalPrice={totalPrice}
      />
      <Button
        disabled={!itemCount || unavailable || pending || editingQuantity}
        onClick={() => void navigate(PATHS.checkout)}
      >
        Перейти к оформлению <ArrowRight size={18} aria-hidden="true" />
      </Button>
      {unavailable && (
        <p className={styles.warning}>Для оформления измените или удалите недоступные позиции.</p>
      )}
      <p>
        Стоимость предварительная. Окончательную сумму согласуем с вами после рассмотрения заявки.
      </p>
    </aside>
  );
}
