import { useMemo, useState } from 'react';
import { Circle, Minus, Plus, ShoppingCart } from 'lucide-react';
import { Button, IconButton, Radio, Select } from '../../components/ui';
import type { Product, ProductConfiguration } from '../../types/product.types';
import { formatPrice } from '../../utils/formatPrice';
import { ProductPriceSummary } from '../calculator/ProductPriceSummary';
import styles from './ProductConfigurator.module.css';

function modifier(price: number) {
  return price ? (price > 0 ? '+' : '') + formatPrice(price) : '';
}
type FinishSelection = Pick<ProductConfiguration, 'colorId' | 'materialId'>;

interface ConfiguratorProps extends FinishSelection {
  product: Product;
  onChange: (selection: FinishSelection) => void;
}

function QuantitySelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const count = Number(value);
  const valid = isQuantity(value);
  return (
    <div>
      <div className={styles.quantity}>
        <label htmlFor="quantity">Количество</label>
        <div>
          <IconButton
            icon={Minus}
            label="Уменьшить количество"
            disabled={!valid || count === 1}
            onClick={() => onChange(String(count - 1))}
          />
          <input
            id="quantity"
            name="quantity"
            type="text"
            inputMode="numeric"
            value={value}
            aria-invalid={!valid}
            aria-describedby={valid ? undefined : 'quantity-error'}
            onChange={(event) => onChange(event.target.value)}
          />
          <IconButton
            icon={Plus}
            label="Увеличить количество"
            disabled={!valid || !Number.isSafeInteger(count + 1)}
            onClick={() => onChange(String(count + 1))}
          />
        </div>
      </div>
      {!valid && (
        <p className={styles.error} id="quantity-error" role="alert">
          {count > Number.MAX_SAFE_INTEGER
            ? 'Слишком большое количество. Уменьшите число изделий.'
            : 'Укажите целое число больше нуля.'}
        </p>
      )}
    </div>
  );
}

function isQuantity(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

export function ProductConfigurator({ product, materialId, colorId, onChange }: ConfiguratorProps) {
  const { materials, colors, parameters } = product;
  const [choices, setChoices] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      parameters.map((param) => [
        param.id,
        param.values.find((value) => value.isDefault)?.id ?? '',
      ]),
    ),
  );
  const [quantity, setQuantity] = useState('1');
  const complete =
    materials.some((material) => material.id === materialId) &&
    colors.some((color) => color.id === colorId) &&
    parameters.every((param) => !param.isRequired || choices[param.id]) &&
    isQuantity(quantity);
  const configuration = useMemo<ProductConfiguration | null>(
    () =>
      complete
        ? {
            materialId,
            colorId,
            parameterValueIds: Object.values(choices).filter(Boolean),
            quantity: Number(quantity),
          }
        : null,
    [complete, materialId, colorId, choices, quantity],
  );

  return (
    <section className={styles.config} aria-label="Настройка изделия">
      <h2>Параметры изделия</h2>
      <fieldset>
        <legend>Материал</legend>
        <div className={styles.materials}>
          {materials.map((material) => (
            <Radio
              key={material.id}
              name="materialId"
              value={material.id}
              checked={material.id === materialId}
              onChange={() => onChange({ materialId: material.id, colorId })}
              label={
                <>
                  <b>{material.name}</b> {modifier(material.priceModifier)}
                  {material.description && <small>{material.description}</small>}
                </>
              }
            />
          ))}
        </div>
        {!materials.length && <p>Нет доступных материалов.</p>}
      </fieldset>
      <fieldset>
        <legend>Цвет</legend>
        <div className={styles.colors}>
          {colors.map((color) => (
            <Radio
              key={color.id}
              name="colorId"
              value={color.id}
              checked={color.id === colorId}
              onChange={() => onChange({ materialId, colorId: color.id })}
              label={
                <>
                  <Circle aria-hidden="true" size={22} fill={color.hexCode} strokeWidth={0.75} />
                  {color.name} {modifier(color.priceModifier)}
                </>
              }
            />
          ))}
        </div>
        {!colors.length && <p>Нет доступных цветов.</p>}
      </fieldset>
      {!!parameters.length && (
        <div className={styles.params}>
          {parameters.map((param) => (
            <Select
              key={param.id}
              name={'parameter-' + param.id}
              label={param.name + (param.isRequired ? ' *' : '')}
              required={param.isRequired}
              value={choices[param.id] ?? ''}
              onChange={(event) => setChoices({ ...choices, [param.id]: event.target.value })}
              error={
                param.isRequired && !choices[param.id]
                  ? 'Для расчёта выберите значение.'
                  : undefined
              }
            >
              <option value="">{param.isRequired ? 'Выберите значение' : 'Без выбора'}</option>
              {param.values.map((value) => (
                <option key={value.id} value={value.id}>
                  {value.value}
                  {param.unit ? ' ' + param.unit : ''}
                  {value.isDefault ? ' (стандарт)' : ''} {modifier(value.priceModifier)}
                </option>
              ))}
            </Select>
          ))}
        </div>
      )}
      <QuantitySelector value={quantity} onChange={setQuantity} />
      <ProductPriceSummary product={product} configuration={configuration} />
      <Button disabled title="Корзина пока недоступна">
        <ShoppingCart size={19} aria-hidden="true" />В корзину · пока недоступно
      </Button>
    </section>
  );
}
