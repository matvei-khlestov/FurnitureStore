import { Alert, Button } from '../../components/ui';
import type { CartItem } from '../../types/cart.types';
import { formatPrice } from '../../utils/formatPrice';
import { CartPriceBreakdown } from '../cart/CartSummary';
import type { useOrderCalculation } from './useOrderCalculation';
import styles from '../cart/CartSummary.module.css';

interface SummaryProps {
  selected: CartItem[];
  calculation: ReturnType<typeof useOrderCalculation>;
  submitting: boolean;
  blocked: boolean;
  warning: string;
  error: string;
  onRetry(): void;
}

export function CheckoutSummary({
  selected,
  calculation,
  submitting,
  blocked,
  warning,
  error,
  onRetry,
}: SummaryProps) {
  const { data, loading, needsRefresh } = calculation;
  const totalQuantity = selected.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <aside className={styles.summary} aria-label="Итого по заявке">
      <h2>Ваша заявка</h2>
      <CartPriceBreakdown
        itemCount={selected.length}
        totalQuantity={totalQuantity}
        itemsPrice={data?.itemsPrice}
        totalPrice={data?.totalPrice}
      >
        <div>
          <dt>Доставка</dt>
          <dd>{data ? formatPrice(data.deliveryPrice) : '—'}</dd>
        </div>
        <div>
          <dt>Сборка</dt>
          <dd>{data ? formatPrice(data.assemblyPrice) : '—'}</dd>
        </div>
      </CartPriceBreakdown>
      {warning && <Alert variant="warning">{warning}</Alert>}
      <Button
        type="submit"
        disabled={!data || blocked}
        loading={loading || submitting}
        aria-description={loading ? 'Расчёт стоимости' : undefined}
      >
        Оформить заявку
      </Button>
      {!selected.length ? (
        <Alert>Выберите хотя бы одну позицию для оформления.</Alert>
      ) : calculation.error || needsRefresh ? (
        <>
          <Alert variant="error">
            {needsRefresh
              ? 'Проверьте доступность и стоимость изделий в корзине.'
              : 'Не удалось рассчитать стоимость заявки.'}
          </Alert>
          <Button variant="secondary" onClick={onRetry} disabled={blocked}>
            Повторить расчёт
          </Button>
        </>
      ) : (
        !loading && !data && <p className={styles.warning}>Для расчёта укажите адрес доставки.</p>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      <p>
        Стоимость является предварительной. Окончательная стоимость и сроки изготовления
        согласовываются после рассмотрения заявки.
      </p>
    </aside>
  );
}
