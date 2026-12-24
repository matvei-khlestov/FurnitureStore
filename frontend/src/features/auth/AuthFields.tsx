import { Input } from '../../components/ui';
import { PasswordInput } from './PasswordInput';

export function EmailInput({ error, login = false }: { error?: string; login?: boolean }) {
  return (
    <Input
      label="Электронная почта"
      type="email"
      autoComplete={login ? 'username' : 'email'}
      name="email"
      required
      autoCapitalize="none"
      maxLength={255}
      error={error}
    />
  );
}

export function NewPasswordFields({
  errors,
  reset = false,
}: {
  errors: Record<string, string>;
  reset?: boolean;
}) {
  return (
    <>
      <PasswordInput
        label={reset ? 'Новый пароль' : 'Пароль'}
        error={errors.password}
        hint="Не менее 8 символов"
      />
      <PasswordInput
        name="confirmPassword"
        label="Подтверждение пароля"
        error={errors.confirmPassword}
      />
    </>
  );
}
