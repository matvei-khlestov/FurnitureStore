import { Link, useLocation } from 'react-router-dom';
import { Alert, Button, Checkbox } from '../../components/ui';
import { EmailInput } from '../../features/auth/AuthFields';
import { PasswordInput } from '../../features/auth/PasswordInput';
import { fieldText, useAuthForm } from '../../features/auth/useAuthForm';
import { normalizeEmail, validateLogin } from '../../features/auth/validation';
import { useAuth } from '../../hooks/useAuth';
import { PATHS } from '../../router/paths';
import styles from './AuthPages.module.css';

export function LoginPage() {
  const { login, canRemember } = useAuth();
  const { state } = useLocation();
  const { formProps, loading, errors, error } = useAuthForm(
    (data) => ({
      email: normalizeEmail(fieldText(data, 'email')),
      password: fieldText(data, 'password'),
    }),
    validateLogin,
    (values, data) => login(values, data.has('remember')),
  );
  return (
    <>
      <title>Вход — FurnitureStore</title>
      <h1>Вход</h1>
      <form {...formProps} className={styles.form}>
        <EmailInput login error={errors.email} />
        <PasswordInput current error={errors.password} />
        <div className={styles.options}>
          {canRemember && <Checkbox name="remember" label="Запомнить меня" />}
          <Link to={PATHS.forgotPassword}>Забыли пароль?</Link>
        </div>
        {error && <Alert variant="error">{error}</Alert>}
        <Button type="submit" loading={loading}>
          Войти
        </Button>
      </form>
      <p className={styles.links}>
        Нет аккаунта?{' '}
        <Link to={PATHS.register} state={state}>
          Зарегистрироваться
        </Link>
      </p>
    </>
  );
}
