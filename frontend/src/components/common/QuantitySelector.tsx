import { useId, useLayoutEffect, useRef } from 'react';
import { Minus, Plus } from 'lucide-react';
import { IconButton } from '../ui';
import { isQuantity, validQuantityInput } from '../../services/cartValidation';
import styles from './QuantitySelector.module.css';

interface QuantityProps {
  value: string;
  onChange(value: string): void;
  disabled?: boolean;
  onCommit?(): void;
  name?: string;
}

export function QuantitySelector({
  value,
  onChange,
  disabled,
  onCommit,
  name = 'quantity',
}: QuantityProps) {
  const id = useId();
  const count = Number(value);
  const valid = validQuantityInput(value);
  const latest = useRef(count);
  useLayoutEffect(() => {
    latest.current = count;
  }, [count]);

  // Several steps can arrive before the controlled input renders again.
  function step(delta: number) {
    const next = latest.current + delta;
    if (!isQuantity(next)) return;
    latest.current = next;
    onChange(String(next));
  }
  return (
    <div>
      <div className={styles.quantity}>
        <label htmlFor={id}>Количество</label>
        <div>
          <IconButton
            icon={Minus}
            label="Уменьшить количество"
            disabled={disabled || !valid || count === 1}
            onClick={() => step(-1)}
          />
          <input
            id={id}
            name={name}
            type="text"
            inputMode="numeric"
            value={value}
            disabled={disabled}
            aria-invalid={!valid}
            aria-describedby={valid ? undefined : id + '-error'}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && valid) onCommit?.();
            }}
          />
          <IconButton
            icon={Plus}
            label="Увеличить количество"
            disabled={disabled || !valid || !isQuantity(count + 1)}
            onClick={() => step(1)}
          />
        </div>
      </div>
      {!valid && (
        <p className={styles.error} id={id + '-error'} role="alert">
          {count > 2147483647
            ? 'Слишком большое количество. Уменьшите число изделий.'
            : 'Укажите целое число больше нуля.'}
        </p>
      )}
    </div>
  );
}
