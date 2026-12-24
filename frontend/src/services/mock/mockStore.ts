import { storageService } from '../storage/storageService';
import { createSeed, type MockState } from './seed';
import { isMockState } from './validateState';
import { isMockAuth, readMockAuth } from './mockCredentials';

const STATE_KEY = 'mock:v1';

function loadState(): MockState {
  const saved = storageService.read(STATE_KEY, isMockState);
  if (saved) {
    const state = { ...saved, seedVersion: saved.seedVersion ?? 1, auth: readMockAuth(saved.auth) };
    if (state.seedVersion === 1) {
      // Extend the original two-category seed once, preserving any edits and the current session.
      const { categories, seedVersion } = createSeed();
      const ids = new Set(state.categories.map(({ id }) => id));
      state.categories.push(...categories.slice(2).filter(({ id }) => !ids.has(id)));
      state.seedVersion = seedVersion;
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
  async read<T>(select: (state: MockState) => T): Promise<T> {
    await mockDelay();
    return select(loadState());
  },

  async update<T>(change: (draft: MockState) => T): Promise<T> {
    await mockDelay();
    const draft = loadState();
    const result = change(draft);
    if (!isMockState(draft) || !isMockAuth(draft.auth))
      throw new Error('Нарушена структура тестовых данных.');
    storageService.write(STATE_KEY, draft);
    return result;
  },
};
