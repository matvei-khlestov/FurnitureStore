import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button } from '../../components/ui';
import { EmailInput } from '../../features/auth/AuthFields';
import { fieldText, useAuthForm } from '../../features/auth/useAuthForm';
import { normalizeEmail, validateEmail } from '../../features/auth/validation';
import { PATHS } from '../../router/paths';
import { authService } from '../../services/authService';
import styles from './AuthPages.module.css';

export function ForgotPasswordPage() {
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const { formProps, loading, succeeded, errors, error } = useAuthForm(
    (data) => ({ email: normalizeEmail(fieldText(data, 'email')) }),
    validateEmail,
    async (values) => {
      const result = await authService.forgotPassword(values, setToken);
      setMessage(result.message);
    },
  );

  return (
    <>
      <title>Восстановление пароля — FurnitureStore</title>
      <h1>Восстановление пароля</h1>
      {succeeded ? (
        <div className={styles.form}>
          <Alert variant="info">{message}</Alert>
          {token && (
            <Link
              to={{ pathname: PATHS.resetPassword, hash: 'token=' + encodeURIComponent(token) }}
            >
              Установить новый пароль
            </Link>
          )}
        </div>
      ) : (
        <>
          <p className={styles.description}>
            Укажите электронную почту, с которой вы зарегистрировались, чтобы получить ссылку для
            смены пароля.
          </p>
          <form {...formProps} className={styles.form}>
            <EmailInput error={errors.email} />
            {error && <Alert variant="error">{error}</Alert>}
            <Button type="submit" loading={loading}>
              Отправить ссылку
            </Button>
          </form>
        </>
      )}
      <p className={styles.links}>
        <Link to={PATHS.login}>Вернуться ко входу</Link>
      </p>
    </>
  );
}
