import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Alert } from '../components/ui';
import { ApiError } from '../services/api/ApiError';
import { authService } from '../services/authService';
import { authSession, type Session } from '../services/storage/authSession';
import type { LoginRequest } from '../types/auth.types';
import type { User } from '../types/user.types';
import { AuthContext } from './AuthContext';

interface ActiveSession extends Session {
  user: User;
}

function ensureActive(user: User) {
  if (!user.isActive)
    throw new ApiError({
      status: 403,
      code: 'ACCOUNT_DISABLED',
      path: '/api/users/me',
      message: 'Учётная запись неактивна.',
    });
}

function isInvalidSession(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isInitializing, setInitializing] = useState(true);
  const [notice, setNotice] = useState('');

  const endSession = useCallback((token: string) => {
    setSession((current) => (current?.accessToken === token ? null : current));
    try {
      authSession.clear(token);
    } catch {
      setNotice('Не удалось удалить сохранённую сессию. Проверьте доступ к хранилищу браузера.');
    }
  }, []);

  const expireSession = useCallback(
    (token: string) => {
      setNotice('Срок действия сессии истёк. Войдите снова.');
      endSession(token);
    },
    [endSession],
  );

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const saved = authSession.read();
      if (!saved) return;
      try {
        const user = await authService.getMe(saved.accessToken);
        ensureActive(user);
        if (!cancelled) setSession({ ...saved, user });
      } catch (error) {
        if (!isInvalidSession(error)) throw error;
        if (!cancelled) endSession(saved.accessToken);
      }
    }
    restore()
      .catch(() => {
        if (!cancelled)
          setNotice('Не удалось восстановить сессию. Проверьте доступ к хранилищу браузера.');
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [endSession]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      expireSession(session.accessToken);
    }, session.expiresAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [session, expireSession]);

  async function login(data: LoginRequest, remember: boolean) {
    const { user, accessToken, expiresIn } = await authService.login(data);
    ensureActive(user);
    const next = { accessToken, expiresAt: Date.now() + expiresIn * 1000 };
    authSession.save(next, remember);
    setNotice('');
    setSession({ ...next, user });
  }

  async function logout() {
    if (!session) return;
    try {
      await authService.logout(session.accessToken);
    } catch {
      setNotice('Не удалось подтвердить выход. Локальная сессия завершена.');
    } finally {
      endSession(session.accessToken);
    }
  }

  async function refreshUser() {
    if (!session) return;
    try {
      const user = await authService.getMe(session.accessToken);
      ensureActive(user);
      setSession((current) => (current === session ? { ...current, user } : current));
    } catch (error) {
      if (isInvalidSession(error)) endSession(session.accessToken);
      throw error;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        accessToken: session?.accessToken,
        isAuthenticated: !!session,
        isInitializing,
        canRemember: authSession.canRemember,
        login,
        logout,
        expireSession,
        refreshUser,
      }}
    >
      {notice && <Alert variant="warning">{notice}</Alert>}
      {children}
    </AuthContext.Provider>
  );
}
