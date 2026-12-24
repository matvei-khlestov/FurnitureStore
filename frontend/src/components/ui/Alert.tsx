import type { ComponentProps } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import styles from './Feedback.module.css';

const ICONS = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert };

interface AlertProps extends ComponentProps<'div'> {
  variant?: keyof typeof ICONS;
}

export function Alert({ variant = 'info', className = '', children, ...props }: AlertProps) {
  const Icon = ICONS[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      {...props}
      className={`${styles.alert} ${styles[variant]} ${className}`}
    >
      <Icon aria-hidden="true" size={20} />
      <div>{children}</div>
    </div>
  );
}
