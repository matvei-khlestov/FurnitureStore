import type { ComponentProps } from 'react';
import styles from './Container.module.css';

export function Container({ className = '', ...props }: ComponentProps<'div'>) {
  return <div {...props} className={`${styles.container} ${className}`} />;
}
