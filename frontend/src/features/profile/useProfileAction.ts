import { useSessionAction } from '../../hooks/useSessionAction';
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
  // A wrong current password does not invalidate the active session.
  return useSessionAction(token, 'INVALID_CREDENTIALS');
}
