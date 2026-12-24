import { useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../services/api/ApiError';
import type { FieldError } from '../../types/api.types';

export function fieldText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

export function useAuthForm<T>(
  read: (form: FormData) => T,
  validate: (values: T) => FieldError[],
  send: (values: T, form: FormData) => Promise<void>,
) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const busy = useRef(false);

  function showFields(form: HTMLFormElement, issues: FieldError[]) {
    setErrors(Object.fromEntries(issues.map(({ field, message }) => [field, message])));
    const first = form.elements.namedItem(issues[0].field);
    if (first instanceof HTMLElement) first.focus();
  }

  function onInput(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (field instanceof HTMLInputElement && errors[field.name]) {
      setErrors((current) => ({ ...current, [field.name]: '' }));
    }
    setError('');
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = read(data);
    const issues = validate(values);
    setError('');
    if (issues.length) {
      showFields(form, issues);
      return;
    }

    busy.current = true;
    setErrors({});
    setLoading(true);
    try {
      await send(values, data);
      setSucceeded(true);
    } catch (cause) {
      if (cause instanceof ApiError) {
        const fields = cause.fieldErrors.filter((item) => form.elements.namedItem(item.field));
        if (fields.length) showFields(form, fields);
        else if (cause.code === 'EMAIL_ALREADY_EXISTS')
          showFields(form, [{ field: 'email', message: cause.message }]);
        else if (cause.code === 'INVALID_CREDENTIALS')
          setError('Неверная электронная почта или пароль.');
        else if (cause.code === 'ACCOUNT_DISABLED') setError('Учётная запись неактивна.');
        else setError(cause.message);
      } else {
        setError(
          'Не удалось выполнить операцию. Проверьте доступ к хранилищу браузера и повторите попытку.',
        );
      }
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  return {
    errors,
    error,
    loading,
    succeeded,
    formProps: { onSubmit, onInput, noValidate: true, 'aria-busy': loading },
  };
}
