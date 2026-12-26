import { memo, useEffect, useRef, useState } from 'react';
import { ImageOff, Pencil, Trash2 } from 'lucide-react';
import { generatePath, Link } from 'react-router-dom';
import { ProductSketch } from '../../components/common/ProductSketch';
import { validQuantityInput } from '../../services/cartValidation';
import { QuantitySelector } from '../../components/common/QuantitySelector';
import { Alert, Button, IconButton, Spinner } from '../../components/ui';
import { useCart } from '../../hooks/useCart';
import { PATHS } from '../../router/paths';
import type { CartItem } from '../../types/cart.types';
import { itemConfiguration } from '../../utils/cart';
import { formatPrice } from '../../utils/formatPrice';
import styles from './CartItemCard.module.css';

interface CardProps {
  item: CartItem;
  onEdit: (item: CartItem) => void;
  onDirty: (id: string, dirty: boolean) => void;
}

function CartQuantityControl({
  item,
  onDirty,
  disabled,
}: Pick<CardProps, 'item' | 'onDirty'> & { disabled: boolean }) {
  const { changeQuantity } = useCart();
  const [draft, setDraft] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function commit(value: string) {
    clearTimeout(timer.current);
    if (value !== String(item.quantity)) await changeQuantity(item, Number(value));
    setDraft(undefined);
    onDirty(item.id, false);
  }

  function change(value: string) {
    clearTimeout(timer.current);
    setDraft(value);
    onDirty(item.id, value !== String(item.quantity));
    if (validQuantityInput(value)) timer.current = setTimeout(() => void commit(value), 350);
  }
  return (
    <QuantitySelector
      name={'quantity-' + item.id}
      value={draft ?? String(item.quantity)}
      disabled={disabled}
      onChange={change}
      onCommit={() => {
        if (draft !== undefined) void commit(draft);
      }}
    />
  );
}

export const CartItemDetails = memo(function CartItemDetails({ item }: { item: CartItem }) {
  const path = generatePath(PATHS.product, { productId: item.productId });
  const selection = itemConfiguration(item);
  const state = { selection };
  const fallback = (
    <span className={styles.fallback}>
      <ImageOff size={26} aria-hidden="true" />
      Изображение недоступно
    </span>
  );
  return (
    <>
      <Link
        className={styles.image}
        to={path}
        state={state}
        aria-label={'Открыть изделие · ' + item.productName}
      >
        {item.imageUrl && item.colorHexCode ? (
          <ProductSketch
            url={item.imageUrl}
            alt={item.productName}
            color={{ id: item.colorId, hexCode: item.colorHexCode }}
            material={{ id: item.materialId, name: item.materialName }}
            fallback={fallback}
          />
        ) : (
          fallback
        )}
      </Link>
      <div className={styles.details}>
        <h2>
          <Link to={path} state={state}>
            {item.productName}
          </Link>
        </h2>
        <dl>
          <div>
            <dt>Материал</dt>
            <dd>{item.materialName}</dd>
          </div>
          <div>
            <dt>Цвет</dt>
            <dd>{item.colorName}</dd>
          </div>
          {item.parameters.map((p) => (
            <div key={p.parameterId}>
              <dt>{p.name}</dt>
              <dd>
                {p.value}
                {p.unit && ' ' + p.unit}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
});

export function CartItemCard({ item, onEdit, onDirty }: CardProps) {
  const { isPending, isAdding, clearing, remove } = useCart();
  const pending = isPending(item.id);
  const disabled = pending || clearing || isAdding(item.productId);
  const [editingQuantity, setEditingQuantity] = useState(false);
  const [removing, setRemoving] = useState(false);
  return (
    <article className={styles.card} aria-label={item.productName} aria-busy={pending}>
      <div className={styles.top}>
        <CartItemDetails item={item} />
        <IconButton
          icon={Trash2}
          label={'Удалить из корзины · ' + item.productName}
          disabled={disabled}
          loading={pending && removing}
          onClick={async () => {
            setRemoving(true);
            if ((await remove(item)).status === 'success') onDirty(item.id, false);
            setRemoving(false);
          }}
        />
      </div>
      {!item.isAvailable && (
        <Alert variant="warning">
          Эта конфигурация недоступна. Измените параметры или удалите позицию. Показана последняя
          рассчитанная цена.
        </Alert>
      )}
      <div className={styles.controls}>
        <Button variant="ghost" disabled={disabled || editingQuantity} onClick={() => onEdit(item)}>
          <Pencil size={16} aria-hidden="true" />
          Изменить конфигурацию
        </Button>
        <div className={styles.price}>
          <span>За изделие</span>
          <strong>{formatPrice(item.calculatedPrice)}</strong>
        </div>
        <CartQuantityControl
          item={item}
          disabled={disabled || !item.isAvailable}
          onDirty={(id, dirty) => {
            setEditingQuantity(dirty);
            onDirty(id, dirty);
          }}
        />
        <div className={styles.amount}>
          <span>Сумма</span>
          <strong>
            {pending && !removing ? <Spinner size={18} /> : formatPrice(item.totalPrice)}
          </strong>
        </div>
      </div>
    </article>
  );
}
