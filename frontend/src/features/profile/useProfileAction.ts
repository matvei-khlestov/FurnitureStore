import { useLayoutEffect, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { ApiError } from '../../services/api/ApiError';
import { ProfileConflict } from '../../services/userValidation';
import { WRONG_PASSWORD } from './validation';

export function profileError(cause: unknown) {
  if (cause instanceof ProfileConflict) return '';
  if (cause instanceof ApiError) {
    if (cause.code === 'EMAIL_ALREADY_EXISTS')
      return [{ field: 'email', message: 'Эта электронная почта уже используется.' }];
    if (cause.code === 'INVALID_CREDENTIALS')
      return [{ field: 'currentPassword', message: WRONG_PASSWORD }];
    if (cause.status === 403) return 'Нет доступа к изменению данных.';
    if (cause.code === 'NETWORK_ERROR' || cause.code === 'INVALID_RESPONSE')
      return 'Не удалось подтвердить результат. Проверьте данные перед повторной попыткой.';
  }
  return 'Не удалось сохранить изменения. Попробуйте ещё раз.';
}

export function useProfileAction(token: string) {
  const { expireSession } = useAuth();
  const controller = useRef<AbortController | null>(null);
  useLayoutEffect(() => () => controller.current?.abort(), [token]);
  return async function run<T>(request: (signal: AbortSignal) => Promise<T>) {
    const active = new AbortController();
    controller.current?.abort();
    controller.current = active;
    try {
      const data = await request(active.signal);
      active.signal.throwIfAborted();
      return data;
    } catch (error) {
      if (
        !active.signal.aborted &&
        error instanceof ApiError &&
        (error.code === 'ACCOUNT_DISABLED' ||
          (error.status === 401 && error.code !== 'INVALID_CREDENTIALS'))
      )
        expireSession(token);
      throw error;
    } finally {
      if (controller.current === active) controller.current = null;
    }
  };
}
