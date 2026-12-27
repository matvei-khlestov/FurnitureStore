import { useEffect } from 'react';
import { Alert, Button, Spinner } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { ApiError } from '../../services/api/ApiError';
import styles from './Orders.module.css';

export function OrderFeedback({
  error,
  retry,
  subject,
}: {
  error?: Error;
  retry: () => void;
  subject: string;
}) {
  const { accessToken, expireSession } = useAuth();
  const status = error instanceof ApiError ? error.status : undefined;
  const expired =
    status === 401 || (error instanceof ApiError && error.code === 'ACCOUNT_DISABLED');
  useEffect(() => {
    if (expired && accessToken) expireSession(accessToken);
  }, [expired, accessToken, expireSession]);
  if (!error || expired) return <Spinner label="Загрузка данных" />;
  if (status === 403) return <Alert variant="error">Нет доступа к данным заявки.</Alert>;
  return (
    <div className={styles.feedback}>
      <Alert variant="error">Не удалось загрузить {subject}. Попробуйте ещё раз.</Alert>
      <Button variant="secondary" onClick={retry}>
        Повторить
      </Button>
    </div>
  );
}

const DATE_TIME = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' });

export function OrderTime({ value }: { value: string }) {
  return <time dateTime={value}>{DATE_TIME.format(new Date(value))}</time>;
}
