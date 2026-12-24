import { useForm } from '../../hooks/useForm';
import { ApiError } from '../../services/api/ApiError';
import type { FieldError } from '../../types/api.types';

export { fieldText } from '../../hooks/useForm';

function authError(cause: unknown) {
  if (!(cause instanceof ApiError)) {
    return 'Не удалось выполнить операцию. Проверьте доступ к хранилищу браузера и повторите попытку.';
  }
  if (cause.code === 'EMAIL_ALREADY_EXISTS') return [{ field: 'email', message: cause.message }];
  if (cause.code === 'INVALID_CREDENTIALS') return 'Неверная электронная почта или пароль.';
  if (cause.code === 'ACCOUNT_DISABLED') return 'Учётная запись неактивна.';
  return cause.message;
}

export function useAuthForm<T>(
  read: (form: FormData) => T,
  validate: (values: T) => FieldError[],
  send: (values: T, form: FormData) => Promise<void>,
) {
  return useForm(read, validate, send, authError);
}
