import { useLayoutEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import { ApiError } from '../services/api/ApiError';

export function useSessionAction(token: string, keepSessionCode?: string) {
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
          (error.status === 401 && error.code !== keepSessionCode))
      )
        expireSession(token);
      throw error;
    } finally {
      if (controller.current === active) controller.current = null;
    }
  };
}
