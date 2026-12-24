import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  heading?: 'h1' | 'h2' | 'h3';
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  heading: Heading = 'h2',
}: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      {icon && <div aria-hidden="true">{icon}</div>}
      <Heading>{title}</Heading>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
