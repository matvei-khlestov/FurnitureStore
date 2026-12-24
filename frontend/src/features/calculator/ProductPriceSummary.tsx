import { useMemo, type ReactNode } from 'react';
import { Alert, Button, Spinner } from '../../components/ui';
import { useRequest } from '../../hooks/useRequest';
import { productService } from '../../services/catalogServices';
import { ApiError } from '../../services/api/ApiError';
import type { Product, ProductConfiguration, ProductPrice } from '../../types/product.types';
import { formatPrice } from '../../utils/formatPrice';
import styles from './ProductPriceSummary.module.css';

export type ConfigurationAction = (
  configuration: ProductConfiguration | null,
  unitPrice?: number,
) => ReactNode;

interface SummaryProps {
  action: ConfigurationAction;
  product: Product;
  configuration: ProductConfiguration | null;
}

interface BreakdownProps {
  product: Product;
  configuration: ProductConfiguration;
  price: ProductPrice;
}

function Breakdown({ product, configuration, price }: BreakdownProps) {
  const material = product.materials.find((entry) => entry.id === configuration.materialId);
  const color = product.colors.find((entry) => entry.id === configuration.colorId);
  return (
    <dl className={styles.lines}>
      <div>
        <dt>Базовая стоимость</dt>
        <dd>{formatPrice(price.basePrice)}</dd>
      </div>
      <div>
        <dt>Материал · {material?.name}</dt>
        <dd>{formatPrice(price.materialPriceModifier)}</dd>
      </div>
      <div>
        <dt>Цвет · {color?.name}</dt>
        <dd>{formatPrice(price.colorPriceModifier)}</dd>
      </div>
      <div>
        <dt>
          Индивидуальные параметры
          {product.parameters.map((parameter) => {
            const option = parameter.values.find(({ id }) =>
              configuration.parameterValueIds.includes(id),
            );
            if (!option) return null;
            return (
              <small key={parameter.id}>
                {parameter.name} · {option.value} {parameter.unit}
                {option.priceModifier !== 0 && ' (' + formatPrice(option.priceModifier) + ')'}
              </small>
            );
          })}
        </dt>
        <dd>{formatPrice(price.parametersPriceModifier)}</dd>
      </div>
      <div>
        <dt>За одно изделие</dt>
        <dd>{formatPrice(price.unitPrice)}</dd>
      </div>
      <div>
        <dt>Количество</dt>
        <dd>{price.quantity} шт.</dd>
      </div>
      <div className={styles.total}>
        <dt>Итого</dt>
        <dd>{formatPrice(price.totalPrice)}</dd>
      </div>
    </dl>
  );
}

export function ProductPriceSummary({ product, configuration, action }: SummaryProps) {
  const calculate = useMemo(
    () =>
      configuration &&
      ((signal: AbortSignal) => productService.calculatePrice(product.id, configuration, signal)),
    [configuration, product.id],
  );
  const { data, loading, error, retry } = useRequest(calculate);
  return (
    <>
      <section className={styles.summary} aria-label="Предварительная стоимость">
        <h3>Предварительная стоимость</h3>
        <div aria-live="polite" aria-busy={loading}>
          {!configuration && (
            <p>Для расчёта выберите обязательные параметры и укажите количество.</p>
          )}
          {loading && <Spinner label="Расчёт стоимости" />}
          {error && (
            <>
              <Alert variant="error">
                {error instanceof ApiError && error.status === 422
                  ? error.message
                  : 'Не удалось рассчитать стоимость.'}
              </Alert>
              <Button variant="secondary" onClick={retry}>
                Повторить расчёт
              </Button>
            </>
          )}
          {configuration && data && (
            <Breakdown price={data} configuration={configuration} product={product} />
          )}
        </div>
        <p>Стоимость предварительная и может быть уточнена при согласовании заявки.</p>
      </section>
      {action(data ? configuration : null, data?.unitPrice)}
    </>
  );
}
