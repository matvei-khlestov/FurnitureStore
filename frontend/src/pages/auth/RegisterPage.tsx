import { Link, useLocation } from 'react-router-dom';
import { Alert, Button, Checkbox, Input } from '../../components/ui';
import { EmailInput, NewPasswordFields } from '../../features/auth/AuthFields';
import { fieldText, useAuthForm } from '../../features/auth/useAuthForm';
import { normalizeEmail, validateRegistration } from '../../features/auth/validation';
import { PATHS } from '../../router/paths';
import { authService } from '../../services/authService';
import type { RegisterRequest } from '../../types/auth.types';
import styles from './AuthPages.module.css';

function readRegistration(data: FormData): RegisterRequest {
  return {
    firstName: fieldText(data, 'firstName').trim(),
    lastName: fieldText(data, 'lastName').trim(),
    email: normalizeEmail(fieldText(data, 'email')),
    phone: fieldText(data, 'phone').trim() || null,
    password: fieldText(data, 'password'),
    confirmPassword: fieldText(data, 'confirmPassword'),
    acceptTerms: data.has('acceptTerms'),
  };
}

export function RegisterPage() {
  const { state } = useLocation();
  const { formProps, loading, succeeded, errors, error } = useAuthForm(
    readRegistration,
    validateRegistration,
    async (values) => {
      await authService.register(values);
    },
  );
  return (
    <>
      <title>Регистрация — FurnitureStore</title>
      <h1>Регистрация</h1>
      {succeeded ? (
        <Alert variant="success">
          Аккаунт создан. Теперь вы можете войти с указанной электронной почтой и паролем.
        </Alert>
      ) : (
        <form {...formProps} className={styles.form}>
          <div className={styles.names}>
            <Input
              label="Имя"
              name="firstName"
              required
              autoComplete="given-name"
              maxLength={100}
              error={errors.firstName}
            />
            <Input
              label="Фамилия"
              name="lastName"
              required
              autoComplete="family-name"
              maxLength={100}
              error={errors.lastName}
            />
          </div>
          <EmailInput error={errors.email} />
          <Input
            label="Телефон (необязательно)"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={20}
            error={errors.phone}
          />
          <NewPasswordFields errors={errors} />
          <Checkbox
            required
            name="acceptTerms"
            label="Принимаю условия использования и политику конфиденциальности"
            error={errors.acceptTerms}
          />
          {error && <Alert variant="error">{error}</Alert>}
          <Button type="submit" loading={loading}>
            Зарегистрироваться
          </Button>
        </form>
      )}
      <p className={styles.links}>
        {!succeeded && 'Уже есть аккаунт? '}
        <Link to={PATHS.login} state={state}>
          Войти
        </Link>
      </p>
    </>
  );
}
