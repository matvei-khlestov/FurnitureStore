import { useLayoutEffect, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Alert, Button } from '../../components/ui';
import button from '../../components/ui/Button.module.css';
import { fieldText, useForm } from '../../hooks/useForm';
import { PATHS } from '../../router/paths';
import { userService } from '../../services/userService';
import { PasswordInput } from '../auth/PasswordInput';
import { profileError, useProfileAction } from './useProfileAction';
import { validateChangePassword } from './validation';
import styles from './ProfileForm.module.css';

export function ChangePasswordForm({ token }: { token: string }) {
  const run = useProfileAction(token);
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    const element = form.current;
    return () => element?.reset();
  }, []);
  const { formProps, errors, error, loading, succeeded } = useForm(
    (data) => ({
      currentPassword: fieldText(data, 'currentPassword'),
      newPassword: fieldText(data, 'newPassword'),
      confirmPassword: fieldText(data, 'confirmPassword'),
    }),
    validateChangePassword,
    async (data) => {
      await run((signal) => userService.changePassword(data, token, signal));
      form.current?.reset();
    },
    profileError,
  );
  if (succeeded) return <Navigate to={PATHS.profile} replace state={{ saved: 'password' }} />;
  return (
    <form {...formProps} ref={form} className={styles.form}>
      <fieldset className={styles.fields} disabled={loading}>
        <PasswordInput
          current
          name="currentPassword"
          label="Текущий пароль"
          error={errors.currentPassword}
        />
        <PasswordInput
          name="newPassword"
          label="Новый пароль"
          hint="Не менее 8 символов. Новый пароль должен отличаться от текущего."
          error={errors.newPassword}
        />
        <PasswordInput
          name="confirmPassword"
          label="Подтверждение нового пароля"
          error={errors.confirmPassword}
        />
      </fieldset>
      <p>После смены пароля другие сеансы и ссылки восстановления станут недействительными.</p>
      {error && <Alert variant="error">{error}</Alert>}
      <div className={styles.actions}>
        <Button type="submit" loading={loading}>
          Изменить пароль
        </Button>
        <Link className={button.button + ' ' + button.ghost} to={PATHS.profile}>
          Отмена
        </Link>
      </div>
    </form>
  );
}
