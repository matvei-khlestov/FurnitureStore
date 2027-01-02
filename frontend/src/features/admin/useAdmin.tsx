import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { ApiError } from '../../services/api/ApiError';
import { Confirmation } from './AdminControls';

export function useAdminData<T>(request: (signal: AbortSignal) => Promise<T>) {
  const result = useRequest(request);
  const { expireSession, accessToken } = useAuth();
  const { error } = result;
  useEffect(() => {
    if (
      accessToken &&
      error instanceof ApiError &&
      (error.status === 401 || error.code === 'ACCOUNT_DISABLED')
    )
      expireSession(accessToken);
  }, [error, accessToken, expireSession]);
  return result;
}

export function useDiscard(dirty: boolean, close: () => void) {
  const [confirm, setConfirm] = useState(false);
  return {
    cancel: () => (dirty ? setConfirm(true) : close()),
    dialog: confirm && (
      <Confirmation
        title="Отменить изменения?"
        action="Не сохранять"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          close();
        }}
      >
        Введённые данные будут потеряны.
      </Confirmation>
    ),
  };
}
