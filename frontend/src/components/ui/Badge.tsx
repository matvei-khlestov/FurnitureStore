import type { ComponentProps } from 'react';
import styles from './Feedback.module.css';

interface BadgeProps extends ComponentProps<'span'> {
  variant?: 'neutral' | 'success' | 'info' | 'warning' | 'error';
}

export function Badge({ variant = 'neutral', className = '', ...props }: BadgeProps) {
  return <span {...props} className={`${styles.badge} ${styles[variant]} ${className}`} />;
}
