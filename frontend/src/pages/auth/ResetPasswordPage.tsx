import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alert, Button, Spinner } from '../../components/ui';
import { NewPasswordFields } from '../../features/auth/AuthFields';
import { fieldText, useAuthForm } from '../../features/auth/useAuthForm';
import { validatePassword } from '../../features/auth/validation';
import { useAuth } from '../../hooks/useAuth';
import { PATHS } from '../../router/paths';
import { authService } from '../../services/authService';
import { ApiError } from '../../services/api/ApiError';
import styles from './AuthPages.module.css';

export function ResetPasswordPage() {
  const { hash, search } = useLocation();
  const token =
    new URLSearchParams(hash.slice(1)).get('token') ??
    new URLSearchParams(search).get('token') ??
    '';
  return (
    <>
      <title>Новый пароль — FurnitureStore</title>
      <h1>Новый пароль</h1>
      <ResetForm key={token} token={token} />
      <p className={styles.links}>
        <Link to={PATHS.login}>Вернуться ко входу</Link>
      </p>
    </>
  );
}

function ResetForm({ token }: { token: string }) {
  const { user, logout } = useAuth();
  const [status, setStatus] = useState<'checking' | 'valid' | 'invalid' | 'error'>(
    !token.trim() ? 'invalid' : authService.checkResetToken ? 'checking' : 'valid',
  );
  useEffect(() => {
    if (!token.trim() || !authService.checkResetToken) return;
    let active = true;
    authService
      .checkResetToken(token)
      .then((valid) => {
        if (active) setStatus(valid ? 'valid' : 'invalid');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [token]);

  const { formProps, loading, succeeded, errors, error } = useAuthForm(
    (data) => ({
      password: fieldText(data, 'password'),
      confirmPassword: fieldText(data, 'confirmPassword'),
    }),
    validatePassword,
    async (values) => {
      try {
        await authService.resetPassword({ ...values, token });
      } catch (cause) {
        if (cause instanceof ApiError && cause.code === 'INVALID_RESET_TOKEN') setStatus('invalid');
        throw cause;
      }
      if (user) await logout();
    },
  );

  if (status === 'checking') return <Spinner label="Проверка ссылки" />;
  if (status === 'invalid' || status === 'error')
    return (
      <div className={styles.form}>
        <Alert variant="error">
          {status === 'invalid'
            ? 'Ссылка недействительна, уже использована или срок её действия истёк.'
            : 'Не удалось проверить ссылку. Повторите попытку позже.'}
        </Alert>
        <Link to={PATHS.forgotPassword}>Запросить новую ссылку</Link>
      </div>
    );
  if (succeeded) return <Alert variant="success">Пароль изменён. Войдите с новым паролем.</Alert>;

  return (
    <form {...formProps} className={styles.form}>
      <NewPasswordFields errors={errors} reset />
      {error && <Alert variant="error">{error}</Alert>}
      <Button type="submit" loading={loading}>
        Сохранить пароль
      </Button>
    </form>
  );
}
