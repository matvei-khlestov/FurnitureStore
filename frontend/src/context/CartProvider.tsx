import { useEffect, useRef, useState, type ReactNode } from 'react';
import { defaultConfiguration } from '../features/product/configuration';
import { useCatalogChanges } from '../hooks/useCatalogChanges';
import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../services/api/ApiError';
import { cartService } from '../services/cartService';
import { productService } from '../services/catalogServices';
import { isQuantity } from '../services/cartValidation';
import type { Cart, CartItem } from '../types/cart.types';
import type { ProductConfiguration } from '../types/product.types';
import {
  cartTotals,
  checkoutSnapshot,
  DUPLICATE_CONFIGURATION,
  itemConfiguration,
  sameConfiguration,
} from '../utils/cart';
import {
  CartContext,
  type CartContextValue,
  type CartResult,
  type CartSelection,
} from './CartContext';

const EMPTY_CART: Cart = { items: [], totalQuantity: 0, totalPrice: 0 };
const CANCELLED: CartResult = { status: 'cancelled' };

interface View {
  token: string;
  cart: Cart;
  error: string | null;
  notice: CartContextValue['notice'];
  pending: string[];
  pricesChanged: boolean;
}

interface Session {
  token: string;
  signal: AbortSignal;
  cart: Cart;
  locks: Set<string>;
  queues: Map<string, Promise<CartResult>>;
  catalogChanged?: boolean;
}

function invalidSession(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.code === 'ACCOUNT_DISABLED');
}

function failureMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return DUPLICATE_CONFIGURATION;
    if (error.status === 404) return 'Изделие или позиция недоступны. Обновите корзину.';
    if (error.status === 422) return error.message;
    if (error.status === 403) return 'Нет доступа к корзине.';
  }
  return 'Не удалось изменить корзину. Попробуйте ещё раз.';
}

function match(
  items: CartItem[],
  productId: string,
  selection: ProductConfiguration,
  except?: string,
) {
  return items.find(
    (item) =>
      item.productId === productId &&
      item.isAvailable &&
      item.id !== except &&
      sameConfiguration(itemConfiguration(item), selection),
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, accessToken, expireSession } = useAuth();
  const token = user?.role === 'USER' ? accessToken : undefined;
  const [view, setView] = useState<View>();
  const [attempt, setAttempt] = useState(0);
  const session = useRef<Session | null>(null);
  const current = view?.token === token ? view : undefined;
  if (view && !current) setView(undefined);
  const cart = current?.cart ?? EMPTY_CART;
  const pending = current?.pending ?? [];

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pricesChanged = false;
    const initial = { token, notice: null, pending: [] };
    cartService
      .get(token, signal, () => {
        pricesChanged = true;
      })
      .then((cart) => {
        if (signal.aborted) return;
        session.current = { token, signal, cart, locks: new Set(), queues: new Map() };
        setView({ ...initial, cart, error: null, pricesChanged });
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        if (invalidSession(error)) expireSession(token);
        else
          setView({
            ...initial,
            cart: EMPTY_CART,
            error: 'Не удалось загрузить корзину. Попробуйте ещё раз.',
            pricesChanged: false,
          });
      });
    return () => {
      controller.abort();
      session.current = null;
    };
  }, [token, attempt, expireSession]);

  // Refresh in place so edits and attachments on an open checkout survive catalog changes.
  useCatalogChanges(() => {
    const active = session.current;
    if (!active || active.token !== token) return;
    if (active.locks.size) active.catalogChanged = true;
    else if (active.cart.items.length) void refresh();
  }, !!token);

  function reload() {
    if (!current || session.current?.locks.size) return;
    setView(undefined);
    setAttempt((value) => value + 1);
  }

  // Serialize changes to one product while unrelated products can be saved concurrently.
  function run(
    key: string,
    productId: string,
    action: (session: Session, token: string) => Promise<CartResult>,
  ): Promise<CartResult> {
    const active = session.current;
    const exclusive = ['clear', 'checkout', 'refresh'];
    if (
      !token ||
      !current ||
      !active ||
      active.token !== token ||
      active.signal.aborted ||
      active.locks.has(key) ||
      exclusive.some((operation) => active.locks.has(operation)) ||
      (exclusive.includes(key) && active.locks.size)
    )
      return Promise.resolve(CANCELLED);
    active.locks.add(key);
    const keys = [...active.locks];
    setView(
      (prev) => prev && { ...prev, pending: keys, notice: key === 'refresh' ? prev.notice : null },
    );
    const task = async (): Promise<CartResult> => {
      try {
        if (active.signal.aborted) return CANCELLED;
        return await action(active, token);
      } catch (error) {
        if (active.signal.aborted) return CANCELLED;
        if (invalidSession(error)) {
          expireSession(token);
          return CANCELLED;
        }
        // Checkout displays its own validation errors and handles uncertain POST outcomes.
        if (key === 'checkout') throw error;
        const message = failureMessage(error);
        setView((prev) => prev && { ...prev, notice: { message, success: false } });
        return { status: 'error', message };
      } finally {
        active.locks.delete(key);
        if (active.queues.get(productId) === operation) active.queues.delete(productId);
        if (!active.signal.aborted) {
          const remaining = [...active.locks];
          setView((prev) => prev && { ...prev, pending: remaining });
          if (!remaining.length && active.catalogChanged) {
            active.catalogChanged = false;
            if (active.cart.items.length) void refresh();
          }
        }
      }
    };
    const operation: Promise<CartResult> = (active.queues.get(productId) ?? Promise.resolve()).then(
      task,
    );
    active.queues.set(productId, operation);
    return operation;
  }

  function confirm(active: Session, items: CartItem[], added = false, changed = false): CartResult {
    if (active.signal.aborted) return CANCELLED;
    const next = cartTotals(items);
    active.cart = next;
    setView(
      (prev) =>
        prev && {
          ...prev,
          cart: next,
          pricesChanged: items.length > 0 && (changed || prev.pricesChanged),
          notice: added
            ? {
                success: true,
                message: changed
                  ? 'Изделие добавлено по обновлённой цене.'
                  : 'Изделие добавлено в корзину.',
              }
            : prev.notice,
        },
    );
    return { status: 'success' };
  }

  function replace(active: Session, item: CartItem, added: boolean, previewPrice?: number) {
    const previous = active.cart.items.find((row) => row.id === item.id);
    const items = previous
      ? active.cart.items.map((row) => (row.id === item.id ? item : row))
      : [item, ...active.cart.items];
    const changed =
      (previewPrice !== undefined && previewPrice !== item.calculatedPrice) ||
      (previous &&
        previous.calculatedPrice !== item.calculatedPrice &&
        sameConfiguration(itemConfiguration(previous), itemConfiguration(item)));
    return confirm(active, items, added, changed);
  }

  function add({ productId, configuration, materialId, colorId, previewPrice }: CartSelection) {
    return run('add:' + productId, productId, async (active, token) => {
      const { signal } = active;
      const selection =
        configuration ??
        defaultConfiguration(await productService.getById(productId, signal), materialId, colorId);
      if (!selection) return { status: 'configure' };
      const existing = match(active.cart.items, productId, selection);
      const quantity = (existing?.quantity ?? 0) + selection.quantity;
      if (!isQuantity(selection.quantity) || !isQuantity(quantity))
        throw new ApiError({
          status: 422,
          code: 'INVALID_QUANTITY',
          path: '/api/cart/items',
          message: 'Проверьте количество изделий.',
        });
      const item = existing
        ? await cartService.update(existing.id, { quantity }, token, signal)
        : await cartService.add({ productId, ...selection }, token, signal);
      return replace(active, item, true, previewPrice);
    });
  }

  function update(
    item: CartItem,
    quantity: number,
    configuration?: ProductConfiguration,
    previewPrice?: number,
  ) {
    return run(item.id, item.productId, async (active, token) => {
      if (configuration && match(active.cart.items, item.productId, configuration, item.id))
        return { status: 'error', message: DUPLICATE_CONFIGURATION };
      const updated = await cartService.update(
        item.id,
        configuration ?? { quantity },
        token,
        active.signal,
      );
      return replace(active, updated, false, previewPrice);
    });
  }

  function remove(item: CartItem) {
    return run(item.id, item.productId, async (active, token) => {
      await cartService.remove(item.id, token, active.signal);
      return confirm(
        active,
        active.cart.items.filter((row) => row.id !== item.id),
      );
    });
  }

  function clear() {
    return run('clear', 'clear', async (active, token) => {
      await cartService.clear(token, active.signal);
      return confirm(active, []);
    });
  }

  async function synchronize(active: Session, token: string, purchased?: Set<string>) {
    let changed = false;
    const updated = await cartService.get(token, active.signal, () => {
      changed = true;
    });
    if (purchased && updated.items.some((item) => purchased.has(item.id)))
      throw new Error('Получены устаревшие данные корзины.');
    return confirm(active, updated.items, false, changed);
  }

  function refresh() {
    return session.current?.queues.get('refresh') ?? run('refresh', 'refresh', synchronize);
  }

  async function checkout(selected: CartItem[], create: (signal: AbortSignal) => Promise<void>) {
    // A catalog refresh can start while the form is validating attachments.
    const currentSession = session.current;
    while (currentSession?.queues.has('refresh')) {
      await currentSession.queues.get('refresh');
      if (currentSession.signal.aborted) return CANCELLED;
    }
    return run('checkout', 'checkout', async (active, token) => {
      const purchased = new Set(selected.map((item) => item.id));
      // A different tab may have changed a row before the latest calculation was issued.
      const current = await cartService.get(token, active.signal);
      if (active.signal.aborted) return CANCELLED;
      const rows = current.items.filter((item) => purchased.has(item.id));
      if (JSON.stringify(checkoutSnapshot(selected)) !== JSON.stringify(checkoutSnapshot(rows))) {
        confirm(active, current.items);
        return { status: 'outdated' };
      }
      await create(active.signal);
      if (active.signal.aborted) return CANCELLED;
      confirm(
        active,
        active.cart.items.filter((item) => !purchased.has(item.id)),
      );
      try {
        return await synchronize(active, token, purchased);
      } catch (error) {
        if (active.signal.aborted || invalidSession(error)) throw error;
        const message =
          'Заявка создана. Не удалось обновить корзину. Обновите страницу для проверки оставшихся позиций.';
        setView((prev) => prev && { ...prev, notice: { success: false, message } });
        return { status: 'success' };
      }
    });
  }

  return (
    <CartContext.Provider
      value={{
        ...cart,
        itemCount: cart.items.length,
        loading: !!token && !current,
        error: current?.error ?? null,
        pending: pending.length > 0,
        clearing: pending.includes('clear'),
        notice: current?.notice ?? null,
        pricesChanged: !!current?.pricesChanged,
        isPending: (id) =>
          pending.includes(id) || pending.includes('checkout') || pending.includes('refresh'),
        isAdding: (id) =>
          pending.includes('add:' + id) ||
          pending.includes('checkout') ||
          pending.includes('refresh'),
        add,
        update: (item, selection, previewPrice) =>
          update(item, selection.quantity, selection, previewPrice),
        changeQuantity: update,
        remove,
        clear,
        refresh,
        checkout,
        reload,
        dismissNotice: () => setView((prev) => prev && { ...prev, notice: null }),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
