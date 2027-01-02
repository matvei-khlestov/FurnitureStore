import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useCatalogChanges } from '../hooks/useCatalogChanges';
import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../services/api/ApiError';
import { favoriteService } from '../services/favoriteService';
import type { FavoriteItem } from '../types/favorite.types';
import type { Product } from '../types/product.types';
import { FavoritesContext } from './FavoritesContext';

interface FavoritesState {
  token: string;
  signal: AbortSignal;
  items: FavoriteItem[];
  pending: string[];
  error: string | null;
  notice: string | null;
}

function invalidSession(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.code === 'ACCOUNT_DISABLED');
}

function operationMessage(error: unknown, adding: boolean) {
  if (error instanceof ApiError) {
    if (error.code === 'FAVORITE_ALREADY_EXISTS')
      return 'Изделие уже в избранном. Обновите страницу.';
    if (error.code === 'PRODUCT_NOT_AVAILABLE' || (adding && error.status === 404))
      return 'Изделие сейчас недоступно для добавления в избранное.';
    if (error.status === 403) return 'Нет доступа к избранному.';
  }
  return adding
    ? 'Не удалось добавить изделие в избранное. Попробуйте ещё раз.'
    : 'Не удалось удалить изделие из избранного. Попробуйте ещё раз.';
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, accessToken, expireSession } = useAuth();
  const token = user?.role === 'USER' ? accessToken : undefined;
  const [state, setState] = useState<FavoritesState>();
  const [attempt, setAttempt] = useState(0);
  const locks = useRef(new Set<string>());
  const catalogChanged = useRef(false);
  // Never expose the previous session, even before effect cleanup runs.
  const current = state?.token === token ? state : undefined;
  if (state && !current) setState(undefined);
  const items = current?.items ?? [];

  useEffect(() => {
    locks.current.clear();
    catalogChanged.current = false;
    if (!token) return;
    const controller = new AbortController();
    const { signal } = controller;
    const initial = { token, signal, pending: [], notice: null };
    favoriteService
      .getAll(token, signal)
      .then((list) => {
        if (!signal.aborted) setState({ ...initial, items: list, error: null });
      })
      .catch((cause: unknown) => {
        if (signal.aborted) return;
        if (invalidSession(cause)) expireSession(token);
        else
          setState({
            ...initial,
            items: [],
            error: 'Не удалось загрузить избранное. Попробуйте ещё раз.',
          });
      });
    return () => controller.abort();
  }, [token, attempt, expireSession]);

  const syncRating = useCallback(({ id, averageRating, reviewCount }: Product) => {
    setState((prev) => {
      const match = prev?.items.find((item) => item.product.id === id);
      if (
        !prev ||
        !match ||
        (match.product.averageRating === averageRating && match.product.reviewCount === reviewCount)
      )
        return prev;
      const product = { ...match.product, averageRating, reviewCount };
      return {
        ...prev,
        items: prev.items.map((item) => (item === match ? { ...item, product } : item)),
      };
    });
  }, []);

  function reload() {
    if (!current || current.pending.length) return;
    setState(undefined);
    setAttempt((value) => value + 1);
  }

  useCatalogChanges(() => {
    if (locks.current.size) catalogChanged.current = true;
    else reload();
  }, !!token);

  function isFavorite(productId: string) {
    return items.some((item) => item.product.id === productId);
  }

  async function change(productId: string, adding: boolean) {
    if (
      !current ||
      current.error ||
      current.signal.aborted ||
      locks.current.has(productId) ||
      isFavorite(productId) === adding
    )
      return;
    const { signal, token } = current;
    locks.current.add(productId);
    setState((prev) => prev && { ...prev, pending: [...prev.pending, productId], notice: null });
    try {
      const item = adding ? await favoriteService.add({ productId }, token, signal) : undefined;
      if (!adding) await favoriteService.remove(productId, token, signal);
      if (!signal.aborted) {
        setState(
          (prev) =>
            prev && {
              ...prev,
              items: item
                ? [item, ...prev.items]
                : prev.items.filter((entry) => entry.product.id !== productId),
            },
        );
      }
    } catch (cause) {
      if (signal.aborted) return;
      if (invalidSession(cause)) expireSession(token);
      else setState((prev) => prev && { ...prev, notice: operationMessage(cause, adding) });
    } finally {
      if (!signal.aborted) {
        locks.current.delete(productId);
        if (!locks.current.size && catalogChanged.current) setAttempt((value) => value + 1);
        setState(
          (prev) => prev && { ...prev, pending: prev.pending.filter((id) => id !== productId) },
        );
      }
    }
  }

  return (
    <FavoritesContext.Provider
      value={{
        items,
        count: items.length,
        loading: !!token && !current,
        error: current?.error ?? null,
        notice: current?.notice ?? null,
        dismissNotice: () => setState((prev) => prev && { ...prev, notice: null }),
        isFavorite,
        isPending: (id) => !!current?.pending.includes(id),
        add: (id) => change(id, true),
        remove: (id) => change(id, false),
        toggle: (id) => change(id, !isFavorite(id)),
        syncRating,
        reload,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}
