import { useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../services/api/ApiError';
import type { FieldError } from '../types/api.types';

export function fieldText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

export function useForm<T>(
  read: (form: FormData) => T,
  validate: (values: T) => FieldError[],
  send: (values: T, form: FormData) => Promise<void>,
  describeError: (cause: unknown) => string | FieldError[],
) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const busy = useRef(false);

  function showFields(form: HTMLFormElement, issues: FieldError[]) {
    setErrors(Object.fromEntries(issues.map(({ field, message }) => [field, message])));
    // Let React render error descriptions and re-enable controls after submission.
    requestAnimationFrame(() => {
      const first = form.elements.namedItem(issues[0].field);
      const control = first instanceof RadioNodeList ? first.item(0) : first;
      if (control instanceof HTMLElement && control.isConnected) control.focus();
    });
  }

  function clearFeedback(name: string) {
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
    setSucceeded(false);
    setError('');
  }

  function onInput(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      clearFeedback(field.name);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = read(data);
    const issues = validate(values);
    setError('');
    setSucceeded(false);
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
      const fields =
        cause instanceof ApiError
          ? cause.fieldErrors.filter((item) => form.elements.namedItem(item.field))
          : [];
      const feedback = fields.length ? fields : describeError(cause);
      if (typeof feedback === 'string') setError(feedback);
      else showFields(form, feedback);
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
    clearFeedback,
    formProps: { onSubmit, onInput, noValidate: true, 'aria-busy': loading },
  };
}
