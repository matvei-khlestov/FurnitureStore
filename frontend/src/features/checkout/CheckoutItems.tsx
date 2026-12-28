import { Alert, Badge, Checkbox } from '../../components/ui';
import type { CartItem } from '../../types/cart.types';
import { selectionKey } from '../../utils/cart';
import { formatPrice } from '../../utils/formatPrice';
import { CheckoutText } from './CheckoutText';
import { CartItemDetails } from '../cart/CartItemCard';
import { CheckoutAttachments, type SelectedFile } from './CheckoutAttachments';
import styles from './CheckoutItems.module.css';

interface FileFields {
  files: Record<string, SelectedFile[]>;
  errors: Record<string, string>;
  changeFiles(name: string, files: SelectedFile[], key?: string): void;
}

interface Selection {
  items: CartItem[];
  selected: CartItem[];
}

interface ItemsProps extends FileFields, Selection {
  onSelect(id: string, checked: boolean): void;
}

interface SelectionProps extends Selection {
  error?: string;
  disabled: boolean;
  onSelectAll(checked: boolean): void;
}

export function CheckoutSelection({
  items,
  selected,
  error,
  disabled,
  onSelectAll,
}: SelectionProps) {
  const available = items.filter((item) => item.isAvailable).length;
  return (
    <fieldset className={styles.items} disabled={disabled} aria-labelledby="selected-heading">
      <div className={styles.heading}>
        <Badge>Шаг 1</Badge>
        <h2 id="selected-heading">Выбранные изделия</h2>
      </div>
      <div className={styles.selection}>
        <Checkbox
          label="Выбрать все"
          disabled={!available}
          checked={available > 0 && selected.length === available}
          ref={(input) => {
            if (input) input.indeterminate = selected.length > 0 && selected.length < available;
          }}
          onChange={(event) => onSelectAll(event.target.checked)}
        />
        <span>
          Выбрано {selected.length} из {items.length}
        </span>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
    </fieldset>
  );
}

export function CheckoutItems({
  items,
  selected,
  onSelect,
  files,
  errors,
  changeFiles,
}: ItemsProps) {
  return (
    <section className={styles.items} aria-labelledby="selected-heading">
      {items.map((item, index) => {
        const checked = selected.includes(item);
        const comment = 'itemComment_' + item.id;
        const name = 'itemAttachments_' + item.id;
        const label = 'позиции ' + (index + 1) + ' · ' + item.productName;
        return (
          <article className={styles.item} key={selectionKey(item)} aria-label={item.productName}>
            <div className={styles.product}>
              <Checkbox
                label={<span className={styles.hidden}>Выбор {label}</span>}
                name="cartItemIds"
                value={item.id}
                checked={checked}
                disabled={!item.isAvailable}
                onChange={(event) => onSelect(item.id, event.target.checked)}
              />
              <CartItemDetails item={item} />
            </div>
            <div className={styles.amount}>
              <span>
                {formatPrice(item.calculatedPrice)} × {item.quantity} шт.
              </span>
              <strong>{formatPrice(item.totalPrice)}</strong>
            </div>
            {!item.isAvailable && (
              <Alert variant="warning">
                Конфигурация недоступна. Вернитесь в корзину, чтобы изменить её.
              </Alert>
            )}
            <fieldset hidden={!checked} disabled={!checked} className={styles.wishes}>
              <CheckoutText
                label="Комментарий к изделию"
                name={comment}
                error={errors[comment]}
                placeholder="Например, уточните размеры"
              />
              <CheckoutAttachments
                name={name}
                label={'Прикрепить файлы к ' + label}
                files={files[selectionKey(item)] ?? []}
                error={errors[name]}
                onChange={(next) => changeFiles(name, next, selectionKey(item))}
              />
            </fieldset>
          </article>
        );
      })}
    </section>
  );
}
