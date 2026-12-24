import { LoaderCircle } from 'lucide-react';
import styles from './Spinner.module.css';

interface SpinnerProps {
  label?: string;
  size?: number;
}

export function Spinner({ label = 'Загрузка', size = 24 }: SpinnerProps) {
  return (
    <span className={styles.spinner} role="status" aria-label={label}>
      <LoaderCircle aria-hidden="true" size={size} />
    </span>
  );
}
