import type { ComponentProps } from 'react';
import styles from './Card.module.css';

export function Card({ className = '', ...props }: ComponentProps<'div'>) {
  return <div {...props} className={`${styles.card} ${className}`} />;
}
