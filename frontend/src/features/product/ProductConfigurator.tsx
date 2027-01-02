import { useMemo, useState } from 'react';
import { Circle } from 'lucide-react';
import { validQuantityInput } from '../../services/cartValidation';
import { QuantitySelector } from '../../components/common/QuantitySelector';
import { parameterChoices } from './configuration';
import { Radio, Select } from '../../components/ui';
import type { Product, ProductConfiguration } from '../../types/product.types';
import { formatPrice } from '../../utils/formatPrice';
import { ProductPriceSummary, type ConfigurationAction } from '../calculator/ProductPriceSummary';
import styles from './ProductConfigurator.module.css';

function modifier(price: number) {
  return price ? (price > 0 ? '+' : '') + formatPrice(price) : '';
}
type FinishSelection = Pick<ProductConfiguration, 'colorId' | 'materialId'>;

interface ConfiguratorProps extends FinishSelection {
  product: Product;
  initial?: ProductConfiguration;
  action: ConfigurationAction;
  onChange: (selection: FinishSelection) => void;
}

export function ProductConfigurator({
  product,
  initial,
  action,
  materialId,
  colorId,
  onChange,
}: ConfiguratorProps) {
  const { materials, colors, parameters } = product;
  const [selected, setChoices] = useState<Record<string, string>>(() =>
    parameterChoices(product, initial?.parameterValueIds),
  );
  const choices = useMemo(
    () => parameterChoices(product, Object.values(selected)),
    [product, selected],
  );
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 1));
  const complete =
    materials.some((material) => material.id === materialId) &&
    colors.some((color) => color.id === colorId) &&
    parameters.every((param) => !param.isRequired || choices[param.id]) &&
    validQuantityInput(quantity);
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
      <ProductPriceSummary product={product} configuration={configuration} action={action} />
    </section>
  );
}
