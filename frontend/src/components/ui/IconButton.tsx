import type { LucideIcon } from 'lucide-react';
import { Button, type ButtonProps } from './Button';
import styles from './Button.module.css';

interface IconButtonProps extends Omit<ButtonProps, 'children' | 'aria-label'> {
  icon: LucideIcon;
  label: string;
}

export function IconButton({
  icon: Icon,
  label,
  loading,
  className = '',
  ...props
}: IconButtonProps) {
  return (
    <Button
      variant="ghost"
      {...props}
      loading={loading}
      className={`${styles.icon} ${className}`}
      aria-label={label}
    >
      {!loading && <Icon aria-hidden="true" size={21} />}
    </Button>
  );
}
