import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Button } from '../components/ui';
import { ApiError } from '../services/api/ApiError';
import { authService } from '../services/authService';
import { isProfile } from '../services/authValidation';
import { authSession, type Session } from '../services/storage/authSession';
import type { LoginRequest } from '../types/auth.types';
import type { User, UserProfile } from '../types/user.types';
import { AuthContext, type LogoutGuard } from './AuthContext';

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
  const logoutGuardRef = useRef<LogoutGuard | null>(null);
  const [isInitializing, setInitializing] = useState(true);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [restoreFailed, setRestoreFailed] = useState(false);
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
    const controller = new AbortController();
    const { signal } = controller;
    async function restore() {
      const saved = authSession.read();
      if (!saved) return;
      try {
        const user = await authService.getMe(saved.accessToken, signal);
        ensureActive(user);
        if (!signal.aborted) setSession({ ...saved, user });
      } catch (error) {
        if (!isInvalidSession(error)) throw error;
        if (!signal.aborted) endSession(saved.accessToken);
      }
    }
    restore()
      .catch(() => {
        if (!signal.aborted) setRestoreFailed(true);
      })
      .finally(() => {
        if (!signal.aborted) setInitializing(false);
      });
    return () => {
      controller.abort();
    };
  }, [endSession, restoreAttempt]);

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
    setRestoreFailed(false);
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

  const token = session?.accessToken;
  const userId = session?.user.id;
  const role = session?.user.role;
  const applyProfile = useCallback(
    (profile: UserProfile) => {
      if (!token || profile.id !== userId || profile.role !== role)
        throw new Error('Профиль не соответствует текущей сессии.');
      ensureActive(profile);
      setSession((current) => {
        if (current?.accessToken !== token) return current;
        // A refresh from another tab can finish while this session is saving.
        if (
          isProfile(current.user) &&
          Date.parse(current.user.updatedAt) > Date.parse(profile.updatedAt)
        )
          return current;
        return { ...current, user: profile };
      });
    },
    [token, userId, role],
  );

  const refreshUser = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return;
      try {
        const user = await authService.getMe(token, signal);
        if (signal?.aborted) return;
        if (user.id !== userId || user.role !== role) return expireSession(token);
        applyProfile(user);
      } catch (error) {
        if (!signal?.aborted && isInvalidSession(error)) expireSession(token);
        throw error;
      }
    },
    [token, userId, role, applyProfile, expireSession],
  );

  useEffect(() => {
    if (!userId || !authService.watchUser) return;
    let active: AbortController | undefined;
    const stop = authService.watchUser(userId, () => {
      active?.abort();
      const controller = new AbortController();
      active = controller;
      refreshUser(controller.signal).catch((error) => {
        if (!controller.signal.aborted && !isInvalidSession(error))
          setNotice('Не удалось обновить профиль. Обновите страницу.');
      });
    });
    return () => {
      active?.abort();
      stop();
    };
  }, [userId, refreshUser]);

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
        logoutGuardRef,
        expireSession,
        refreshUser,
        applyProfile,
      }}
    >
      {restoreFailed && !session && (
        <Alert variant="warning">
          Не удалось восстановить сессию. Проверьте подключение и доступ к хранилищу браузера.
          <Button
            variant="ghost"
            onClick={() => {
              setRestoreFailed(false);
              setInitializing(true);
              setRestoreAttempt((value) => value + 1);
            }}
          >
            Повторить загрузку
          </Button>
        </Alert>
      )}
      {notice && <Alert variant="warning">{notice}</Alert>}
      {children}
    </AuthContext.Provider>
  );
}
