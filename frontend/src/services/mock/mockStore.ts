import { storageService } from '../storage/storageService';
import { createSeed, type MockState } from './seed';
import { isMockState } from './validateState';
import { isMockAuth, readMockAuth } from './mockCredentials';

const STATE_KEY = 'mock:v1';

function loadState(): MockState {
  const saved = storageService.read(STATE_KEY, isMockState);
  if (saved) return { ...saved, auth: readMockAuth(saved.auth) };

  const initial = createSeed();
  storageService.write(STATE_KEY, initial);
  return initial;
}

async function delay() {
  await new Promise<void>((resolve) => setTimeout(resolve, 150));
}

export const mockStore = {
  async read<T>(select: (state: MockState) => T): Promise<T> {
    await delay();
    return select(loadState());
  },

  async update<T>(change: (draft: MockState) => T): Promise<T> {
    await delay();
    const draft = loadState();
    const result = change(draft);
    if (!isMockState(draft) || !isMockAuth(draft.auth))
      throw new Error('Нарушена структура тестовых данных.');
    storageService.write(STATE_KEY, draft);
    return result;
  },
};
