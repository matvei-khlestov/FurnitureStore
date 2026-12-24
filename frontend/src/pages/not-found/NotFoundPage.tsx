import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { PATHS } from '../../router/paths';
import styles from '../../components/ui/Button.module.css';

export function NotFoundPage() {
  return (
    <>
      <title>Страница не найдена — FurnitureStore</title>
      <EmptyState
        heading="h1"
        title="404 — Страница не найдена"
        description="Проверьте адрес страницы или вернитесь на главную."
        action={
          <Link className={`${styles.button} ${styles.primary}`} to={PATHS.home}>
            <ArrowLeft size={18} aria-hidden="true" />
            На главную
          </Link>
        }
      />
    </>
  );
}
