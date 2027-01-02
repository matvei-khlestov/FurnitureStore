import { readOrders } from './orderState';
import { addProductImages } from './catalogSeed';
import { storageService } from '../storage/storageService';
import { SEED_VERSION, addProductDetails, createSeed, type MockState } from './seed';
import { isMockState, isStoredState, readCart, readFavorites, readReviews } from './validateState';
import { isMockAuth, readMockAuth } from './mockCredentials';
import { isRow } from '../validation';
import type { CatalogListener } from '../catalogServices';

const STATE_KEY = 'mock:v1';

function addMissing<T extends { id: string }>(saved: T[], additions: T[]) {
  const ids = new Set(saved.map(({ id }) => id));
  saved.push(...additions.filter(({ id }) => !ids.has(id)));
}

function loadState(): MockState {
  const saved = storageService.read(STATE_KEY, isStoredState);
  if (saved) {
    const state: MockState = {
      ...saved,
      ...readCart(saved),
      ...readOrders(saved),
      seedVersion: saved.seedVersion ?? 1,
      auth: readMockAuth(saved.auth),
      reviews: readReviews(saved),
      favorites: readFavorites(saved),
    };
    if (state.seedVersion < 3) {
      const initial = createSeed();
      addMissing(state.categories, initial.categories);
      addMissing(state.materials, initial.materials);
      addMissing(state.colors, initial.colors);
      addMissing(
        state.products,
        initial.products.map((item) => ({ ...item, images: [] })),
      );
      if (
        saved.reviews === undefined &&
        state.users.some((user) => user.id === '1' && user.email === 'buyer@example.test')
      ) {
        state.reviews = initial.reviews.filter(({ productId }) => {
          const original = initial.products.find(({ id }) => id === productId);
          return state.products.some(({ id, name }) => id === productId && name === original?.name);
        });
      }
    }
    if (state.seedVersion < 4) addProductDetails(state.products);
    if (state.seedVersion < 5) addProductImages(state.products);
    if (state.seedVersion < SEED_VERSION) {
      state.seedVersion = SEED_VERSION;
      storageService.write(STATE_KEY, state);
    }
    return state;
  }

  const initial = createSeed();
  storageService.write(STATE_KEY, initial);
  return initial;
}

export async function mockDelay() {
  await new Promise<void>((resolve) => setTimeout(resolve, 150));
}

export const mockStore = {
  watchCatalog(refresh: CatalogListener) {
    return storageService.watch(STATE_KEY, isStoredState, (before, after) => {
      if (!before || !after) return;
      const keys = ['products', 'categories', 'materials', 'colors'] as const;
      const changed = keys.filter(
        (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
      );
      if (changed.length) refresh(changed);
    });
  },
  watchOrders(userId: string, orderId: string | undefined, refresh: () => void) {
    function versions(rows: unknown) {
      if (!Array.isArray(rows)) return [];
      return rows
        .filter(isRow)
        .filter((row) => row.userId === userId && (!orderId || row.id === orderId))
        .map((row) => [row.id, row.status, row.updatedAt]);
    }
    return storageService.watch(STATE_KEY, isStoredState, (before, after) => {
      if (JSON.stringify(versions(before?.orders)) !== JSON.stringify(versions(after?.orders)))
        refresh();
    });
  },
  watchUser(userId: string, refresh: () => void) {
    function sessions(auth: unknown) {
      return isMockAuth(auth) ? auth.sessions.filter((s) => s.userId === userId) : [];
    }
    return storageService.watch(STATE_KEY, isStoredState, (before, after) => {
      const previous = before?.users.find((user) => user.id === userId);
      const current = after?.users.find((user) => user.id === userId);
      const active = sessions(after?.auth);
      if (
        !current ||
        !current.isActive ||
        previous?.updatedAt !== current.updatedAt ||
        previous?.role !== current.role ||
        sessions(before?.auth).some(
          (old) => !active.some((s) => s.digest === old.digest && s.expiresAt === old.expiresAt),
        )
      )
        refresh();
    });
  },
  async read<T>(select: (state: MockState) => T, signal?: AbortSignal): Promise<T> {
    await mockDelay();
    signal?.throwIfAborted();
    return select(loadState());
  },

  async update<T>(
    change: (draft: MockState) => T,
    signal?: AbortSignal,
    skipUnchanged = false,
  ): Promise<T> {
    await mockDelay();
    signal?.throwIfAborted();
    function commit() {
      signal?.throwIfAborted();
      const draft = loadState();
      const before = skipUnchanged ? JSON.stringify(draft) : undefined;
      const result = change(draft);
      if (skipUnchanged && before === JSON.stringify(draft)) return result;
      if (!isMockState(draft) || !isMockAuth(draft.auth))
        throw new Error('Нарушена структура тестовых данных.');
      storageService.write(STATE_KEY, draft);
      return result;
    }
    // Keep read, validation and the single write together across tabs when Web Locks are available.
    const locks = globalThis.window?.navigator.locks;
    return locks ? locks.request('furniturestore:mock:v1', commit) : commit();
  },
};
